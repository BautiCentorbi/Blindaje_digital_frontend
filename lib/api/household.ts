import type { SessionTokens } from "@/lib/auth/auth-storage";
import type { SessionMember } from "@/lib/auth/auth-types";
import { apiFetch } from "./client";

export type HouseholdMember = {
  id: number;
  fullName: string;
  relationship: string | null;
  isOwner: boolean;
  /** Últimos tres números del DNI, o null si no está cargado. */
  documentEnding: string | null;
};

export type NewMemberInput = {
  fullName: string;
  relationship?: string;
  document?: string;
  pin: string;
};

const MEMBERS = "/api/household/members";

const send = <T>(method: string, path: string, body?: unknown) =>
  apiFetch<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const fetchMembers = () => apiFetch<HouseholdMember[]>(MEMBERS);
export const addMember = (input: NewMemberInput) =>
  send<HouseholdMember>("POST", MEMBERS, input);
export const startMemberSession = (id: number, pin: string) =>
  apiFetch<SessionTokens & { member: SessionMember }>(
    `${MEMBERS}/${id}/session`,
    { method: "POST", body: JSON.stringify({ pin }) },
    { changesNothing: true },
  );
export const changeMemberPin = (id: number, pin: string) =>
  send<{
    member: HouseholdMember;
    /** Viene solo si cambió el propio: la sesión anterior deja de servir. */
    session: SessionTokens | null;
  }>("PUT", `${MEMBERS}/${id}/pin`, { pin });
export const setMemberDocument = (id: number, document: string | null) =>
  send<HouseholdMember>("PUT", `${MEMBERS}/${id}/document`, { document });
export const leaveMemberSession = () =>
  apiFetch<SessionTokens>(
    "/api/household/session/leave",
    { method: "POST" },
    { changesNothing: true },
  );
export const removeMember = (id: number) =>
  send<HouseholdMember>("DELETE", `${MEMBERS}/${id}`);
