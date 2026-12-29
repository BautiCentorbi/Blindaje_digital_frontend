import { apiFetch } from "./client";

export type Direction = "ENTRY" | "EXIT";

export type IdentifiedResident = {
  memberId: number;
  fullName: string;
  residence: string;
  unit: string | null;
  lastMovement: { direction: Direction; occurredAt: string } | null;
};

export type ResidentMovement = {
  id: number;
  direction: Direction;
  occurredAt: string;
  fullName: string;
  unit: string | null;
  registeredBy: string;
};

const post = <T>(path: string, body: unknown, changesNothing = false) =>
  apiFetch<T>(
    `/api/access${path}`,
    { method: "POST", body: JSON.stringify(body) },
    { changesNothing },
  );

/** Vacío si el DNI no es de un residente del barrio. */
export const identifyResident = (document: string) =>
  post<IdentifiedResident[]>("/identify", { document }, true);
export const registerResidentMovement = (
  memberId: number,
  document: string,
  direction: Direction,
) => post("/resident-movements", { memberId, document, direction });
export const fetchResidentMovements = () =>
  apiFetch<ResidentMovement[]>("/api/access/resident-movements");
