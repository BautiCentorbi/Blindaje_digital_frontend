import type { SessionMember } from "@/lib/auth/auth-types";
import { apiFetch } from "./client";

export type HouseholdMember = {
  id: number;
  fullName: string;
  relationship: string | null;
  isOwner: boolean;
};

export type NewMemberInput = {
  fullName: string;
  relationship?: string;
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
  send<{ token: string; member: SessionMember }>(
    "POST",
    `${MEMBERS}/${id}/session`,
    { pin },
  );
export const changeMemberPin = (id: number, pin: string) =>
  send<HouseholdMember>("PUT", `${MEMBERS}/${id}/pin`, { pin });
export const removeMember = (id: number) =>
  send<HouseholdMember>("DELETE", `${MEMBERS}/${id}`);
