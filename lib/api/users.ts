import { saveTokens, type SessionTokens } from "@/lib/auth/auth-storage";
import type { HouseholdMember } from "./household";
import { apiFetch } from "./client";

export type AccountRole =
  | "RESIDENT"
  | "GUARD"
  | "SUPERVISOR"
  | "STATION"
  | "ADMIN";

export type Account = {
  id: number;
  username: string;
  fullName: string;
  unit: string | null;
  role: AccountRole;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  members: HouseholdMember[];
};

export type NewAccountInput = {
  username: string;
  fullName: string;
  role: AccountRole;
  unit?: string;
};

/** Solo lo que cambió: lo que no se manda queda como está. */
export type AccountChanges = { fullName?: string; unit?: string };

const USERS = "/api/users";

const post = <T>(path: string, body?: unknown) =>
  apiFetch<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const fetchAccounts = () => apiFetch<Account[]>(USERS);
export const createAccount = (input: NewAccountInput) =>
  post<{ user: Account; password: string }>(USERS, input);
export const resetPassword = (id: number) =>
  post<{ password: string }>(`${USERS}/${id}/password`);
export const setAccountActive = (id: number, active: boolean) =>
  post<{ status: Account["status"] }>(
    `${USERS}/${id}/${active ? "activate" : "suspend"}`,
  );
export const deleteAccount = (id: number) =>
  apiFetch<{ id: number }>(`${USERS}/${id}`, { method: "DELETE" });
export const updateAccount = (id: number, changes: AccountChanges) =>
  apiFetch<Omit<Account, "members">>(`${USERS}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
export const setOwner = (id: number, memberId: number) =>
  post<{ ownerId: number }>(`${USERS}/${id}/members/${memberId}/owner`);
export const resetMemberPin = (id: number, memberId: number) =>
  post<{ pin: string }>(`${USERS}/${id}/members/${memberId}/pin`);

/** Cierra las demás sesiones; esta sigue con el token nuevo. */
export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
) {
  const { token } = await apiFetch<SessionTokens>(`${USERS}/me/password`, {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  // Igual que al ingresar: el personal no guarda el token de renovación.
  saveTokens({ token });
}
