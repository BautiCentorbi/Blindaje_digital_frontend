import { SessionUser } from "./auth-types";

const SESSION_KEY = "blindaje-digital-session";
const TOKEN_KEY = "auth_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const SESSION_EVENT = "blindaje-digital-session-change";
let cachedSessionRaw: string | null | undefined;
let cachedSessionValue: SessionUser | null = null;

function notifySessionChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export type SessionTokens = {
  token: string;
  /** Permite renovar la sesión. La guardia no la guarda: ingresa en cada turno. */
  refreshToken?: string;
};

export function saveTokens({ token, refreshToken }: SessionTokens) {
  localStorage.setItem(TOKEN_KEY, token);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  else localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY);

export function saveSession(user: SessionUser) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  notifySessionChange();
}

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(SESSION_KEY);

  if (raw === cachedSessionRaw) {
    return cachedSessionValue;
  }

  if (!raw) {
    cachedSessionRaw = raw;
    cachedSessionValue = null;
    return null;
  }

  try {
    cachedSessionRaw = raw;
    cachedSessionValue = JSON.parse(raw) as SessionUser;
    return cachedSessionValue;
  } catch {
    cachedSessionRaw = raw;
    cachedSessionValue = null;
    return null;
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  notifySessionChange();
}

export function subscribeToSessionChange(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY) {
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SESSION_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SESSION_EVENT, callback);
  };
}
