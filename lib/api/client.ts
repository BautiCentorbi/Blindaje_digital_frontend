import {
  clearSession,
  getRefreshToken,
  getToken,
  saveTokens,
  type SessionTokens,
} from "@/lib/auth/auth-storage";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const CONNECTION_ERROR =
  "No se pudo conectar con el servidor. Revisá la conexión.";
/** Si se cortó al guardar, el servidor puede haberlo recibido: no se afirma que no. */
const UNCONFIRMED_ERROR =
  "No se pudo conectar con el servidor y no pudimos confirmar si se guardó. Revisá antes de repetir.";

/** Pasado este tiempo, un pedido se da por perdido y libera la pantalla. */
const TIMEOUT_MS = 20_000;
/** Para los que llevan o traen una foto: una conexión lenta pero viva no se corta. */
export const PHOTO_TIMEOUT_MS = 90_000;

type Limits = {
  timeoutMs?: number;
  /** Para los POST que no guardan nada: si fallan, no hay qué revisar. */
  changesNothing?: boolean;
};

/** Falló sin que se sepa si el servidor llegó a hacerlo. */
export const isUnconfirmed = (error: unknown) =>
  !(error instanceof ApiError) || error.status === 0 || error.status >= 500;

/** Qué decir cuando no llega una respuesta que explique lo que pasó. */
const connectionError = (options?: RequestInit, { changesNothing }: Limits = {}) =>
  (changesNothing ?? (!options?.method || options.method === "GET"))
    ? CONNECTION_ERROR
    : UNCONFIRMED_ERROR;

/** `serverFailure` es para un 5xx sin mensaje propio: pudo haberlo hecho igual. */
async function readErrorMessage(
  res: Response,
  serverFailure = CONNECTION_ERROR,
): Promise<string> {
  const body = await res.json().catch(() => null);
  if (body?.errors) return Object.values(body.errors).join(". ");
  return body?.message ?? (res.status >= 500 ? serverFailure : CONNECTION_ERROR);
}

async function send(
  path: string,
  options?: RequestInit,
  limits: Limits = {},
) {
  const { timeoutMs = TIMEOUT_MS } = limits;
  const token = getToken();
  // Con setTimeout y no AbortSignal.timeout: las pruebas pueden adelantar este reloj.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options?.headers,
      },
      signal: controller.signal,
    });
    // La respuesta se lee entera acá: también puede colgarse, y el límite la incluye.
    const body = await res.text();
    return new Response(body || null, { status: res.status });
  } catch {
    throw new ApiError(0, connectionError(options, limits));
  } finally {
    clearTimeout(timer);
  }
}

/** Para pedidos sin sesión, como el login: un 401 no la renueva ni la cierra. */
export async function postPublic<T>(path: string, body: unknown): Promise<T> {
  const res = await send(
    path,
    { method: "POST", body: JSON.stringify(body) },
    { changesNothing: true },
  );
  if (!res.ok) throw new ApiError(res.status, await readErrorMessage(res));
  return res.json();
}

let renewal: Promise<boolean> | null = null;

/**
 * Cambia el token rechazado por uno nuevo. Si el servidor ya no acepta la sesión, la cierra
 * y ProtectedRoute lleva al login; si solo falla la conexión, la conserva.
 */
export function renewSession(rejectedToken: string | null): Promise<boolean> {
  // Ya hay otro: se cambió la contraseña o renovó otra pestaña.
  const token = getToken();
  if (token && token !== rejectedToken) return Promise.resolve(true);

  // Varios pedidos pueden fallar a la vez: renueva uno solo.
  renewal ??= renew().finally(() => {
    renewal = null;
  });
  return renewal;
}

async function renew() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearSession();
    return false;
  }

  // El token de renovación sigue sirviendo aunque se pierda la respuesta: se puede repetir.
  const res = await send(
    "/api/auth/refresh",
    { method: "POST", body: JSON.stringify({ refreshToken }) },
    { changesNothing: true },
  );
  // Mientras tanto pudo cambiar la persona, o renovarla otra pestaña.
  if (getRefreshToken() !== refreshToken) return getToken() !== null;

  if (res.status === 401) {
    clearSession();
    return false;
  }
  if (!res.ok) throw new ApiError(res.status, await readErrorMessage(res));

  saveTokens((await res.json()) as SessionTokens);
  return true;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
  limits?: Limits,
): Promise<T> {
  const token = getToken();
  let res = await send(path, options, limits);
  if (res.status === 401 && (await renewSession(token))) {
    res = await send(path, options, limits);
  }

  if (!res.ok) {
    if (res.status === 401) clearSession();
    const message = await readErrorMessage(res, connectionError(options, limits));
    throw new ApiError(res.status, message);
  }

  return res.json();
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Ocurrió un error inesperado. Probá de nuevo.";
}
