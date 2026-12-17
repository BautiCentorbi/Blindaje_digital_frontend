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

async function readErrorMessage(res: Response): Promise<string> {
  const body = await res.json().catch(() => null);
  if (body?.errors) return Object.values(body.errors).join(". ");
  return body?.message ?? CONNECTION_ERROR;
}

async function send(path: string, options?: RequestInit) {
  const token = getToken();
  try {
    return await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options?.headers,
      },
    });
  } catch {
    throw new ApiError(0, CONNECTION_ERROR);
  }
}

/** Para pedidos sin sesión, como el login: un 401 no la renueva ni la cierra. */
export async function postPublic<T>(path: string, body: unknown): Promise<T> {
  const res = await send(path, { method: "POST", body: JSON.stringify(body) });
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

  const res = await send("/api/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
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
): Promise<T> {
  const token = getToken();
  let res = await send(path, options);
  if (res.status === 401 && (await renewSession(token))) {
    res = await send(path, options);
  }

  if (!res.ok) {
    if (res.status === 401) clearSession();
    throw new ApiError(res.status, await readErrorMessage(res));
  }

  return res.json();
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Ocurrió un error inesperado. Probá de nuevo.";
}
