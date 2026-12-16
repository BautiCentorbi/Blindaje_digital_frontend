import { clearSession } from "@/lib/auth/auth-storage";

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

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const token = localStorage.getItem("auth_token");

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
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

  if (!res.ok) {
    // Sesión vencida o suspendida: ProtectedRoute lleva al login.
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
