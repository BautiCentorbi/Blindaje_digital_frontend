"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { SessionMember, SessionUser } from "./auth-types";
import { disablePush } from "@/lib/push";
import { mapBackendRole } from "./auth-utils";
import {
  ACCOUNT_TOKEN_KEY,
  clearSession,
  getSession,
  saveSession,
  subscribeToSessionChange,
} from "./auth-storage";

interface AuthContextValue {
  user: SessionUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<SessionUser | null>;
  logout: () => void;
  /** Pasa de la cuenta de la residencia a una de sus personas. */
  selectMember: (member: SessionMember, token: string) => void;
  /** Vuelve a preguntar quién está usando la cuenta. */
  leaveMember: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function subscribeToHydrationState() {
  return () => {};
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const user = useSyncExternalStore(
    subscribeToSessionChange,
    getSession,
    () => null,
  );
  const isHydrated = useSyncExternalStore(
    subscribeToHydrationState,
    () => true,
    () => false,
  );
  const isLoading = !isHydrated;

  async function login(email: string, password: string) {
    const BASE = process.env.NEXT_PUBLIC_API_URL;

    let token: string;
    try {
      const res = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      token = data.token;
    } catch {
      return null;
    }

    localStorage.setItem("auth_token", token);
    localStorage.setItem(ACCOUNT_TOKEN_KEY, token);

    // JWT payload contains: sub (username), role, userId, tenantId
    const payload = JSON.parse(atob(token.split(".")[1]));

    const sessionUser: SessionUser = {
      id: String(payload.userId ?? ""),
      name: payload.sub ?? email,
      email: email,
      role: mapBackendRole(payload.role),
    };

    saveSession(sessionUser);
    return sessionUser;
  }

  function logout() {
    // Quien cierra sesión no espera seguir viendo avisos de la casa.
    disablePush().catch(console.error);
    clearSession();
  }

  function selectMember(member: SessionMember, token: string) {
    const session = getSession();
    if (!session) return;
    localStorage.setItem("auth_token", token);
    saveSession({ ...session, member });
  }

  function leaveMember() {
    const session = getSession();
    const accountToken = localStorage.getItem(ACCOUNT_TOKEN_KEY);
    if (!session || !accountToken) return clearSession();
    localStorage.setItem("auth_token", accountToken);
    saveSession({ ...session, member: undefined });
  }

  const value = useMemo(
    () => ({
      user,
      isLoading,
      login,
      logout,
      selectMember,
      leaveMember,
    }),
    [user, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }

  return context;
}

