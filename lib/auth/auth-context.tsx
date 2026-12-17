"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { SessionMember, SessionUser } from "./auth-types";
import { postPublic } from "@/lib/api/client";
import { leaveMemberSession } from "@/lib/api/household";
import { disablePush } from "@/lib/push";
import { mapBackendRole } from "./auth-utils";
import {
  clearSession,
  getSession,
  saveSession,
  saveTokens,
  type SessionTokens,
  subscribeToSessionChange,
} from "./auth-storage";

interface AuthContextValue {
  user: SessionUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => void;
  /** Pasa de la cuenta de la residencia a una de sus personas. */
  selectMember: (member: SessionMember, tokens: SessionTokens) => void;
  /** Vuelve a preguntar quién está usando la cuenta. */
  leaveMember: () => Promise<void>;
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
    const tokens = await postPublic<
      Required<SessionTokens> & {
        // Una API anterior a este dato no lo manda.
        user?: { fullName: string; tenantName: string };
      }
    >("/api/auth/login", { username: email, password });

    // JWT payload contains: sub (username), role, userId, tenantId
    const payload = JSON.parse(atob(tokens.token.split(".")[1]));

    const sessionUser: SessionUser = {
      id: String(payload.userId ?? ""),
      name: tokens.user?.fullName ?? payload.sub ?? email,
      email: email,
      role: mapBackendRole(payload.role),
      tenantName: tokens.user?.tenantName,
    };

    const { token, refreshToken } = tokens;
    // El puesto queda fijo en la entrada: tampoco vuelve a ingresar cada día.
    const isLasting = ["resident", "station"].includes(sessionUser.role);
    saveTokens(isLasting ? { token, refreshToken } : { token });
    saveSession(sessionUser);
    return sessionUser;
  }

  function logout() {
    // Quien cierra sesión no espera seguir viendo avisos de la casa.
    disablePush().catch(console.error);
    clearSession();
  }

  function selectMember(member: SessionMember, tokens: SessionTokens) {
    const session = getSession();
    if (!session) return;
    saveTokens(tokens);
    saveSession({ ...session, member });
  }

  async function leaveMember() {
    try {
      saveTokens(await leaveMemberSession());
      const session = getSession();
      if (session) saveSession({ ...session, member: undefined });
    } catch {
      // Quien pide salir nunca debe quedar adentro, aunque no haya conexión.
      clearSession();
    }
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

