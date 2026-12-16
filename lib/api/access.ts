import { apiFetch } from "./client";

export type IdentifiedResident = {
  memberId: number;
  fullName: string;
  residence: string;
  unit: string | null;
};

export type ResidentEntry = {
  id: number;
  enteredAt: string;
  fullName: string;
  unit: string | null;
  registeredBy: string;
};

const post = <T>(path: string, body: unknown) =>
  apiFetch<T>(`/api/access${path}`, {
    method: "POST",
    body: JSON.stringify(body),
  });

/** Vacío si el DNI no es de un residente del barrio. */
export const identifyResident = (document: string) =>
  post<IdentifiedResident[]>("/identify", { document });
export const registerResidentEntry = (memberId: number, document: string) =>
  post<ResidentEntry>("/resident-entries", { memberId, document });
export const fetchResidentEntries = () =>
  apiFetch<ResidentEntry[]>("/api/access/resident-entries");
