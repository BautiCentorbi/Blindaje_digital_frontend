import { apiFetch } from "./client";

export type LogType =
  | "VISIT_REQUESTED"
  | "VISIT_ANNOUNCED"
  | "VISIT_APPROVED"
  | "VISIT_REJECTED"
  | "VISIT_CANCELLED"
  | "VISIT_UNANSWERED"
  | "VISIT_UNUSED"
  | "VISIT_ENTERED"
  | "VISIT_EXITED"
  | "RESIDENT_ENTERED"
  | "RESIDENT_EXITED";

export type LogEntry = {
  id: number;
  type: LogType;
  occurredAt: string;
  visitId: number | null;
  /** Visitante o residente del que habla el registro. */
  personName: string;
  residence: string;
  unit: string | null;
  vehiclePlate: string | null;
  companionCount: number;
  /** Nota del pedido o de la respuesta. */
  note: string | null;
  /** Vacío si lo hizo el sistema. */
  actorName: string | null;
  actorRole: string | null;
};

export type LogGroup = "access" | "requests";

/** Registros por página; si llegan menos, no hay más. */
export const LOG_PAGE_SIZE = 50;

const ACCESS: LogType[] = [
  "VISIT_ENTERED",
  "VISIT_EXITED",
  "RESIDENT_ENTERED",
  "RESIDENT_EXITED",
];

/** Mismo criterio que usa la API, para los registros que llegan en vivo. */
export const isInGroup = (entry: LogEntry, group?: LogGroup) =>
  !group || ACCESS.includes(entry.type) === (group === "access");

/** De lo más nuevo a lo más viejo, a partir del registro `before`. */
export function fetchLog(group?: LogGroup, before?: number) {
  const params = new URLSearchParams();
  if (group) params.set("group", group);
  if (before) params.set("before", String(before));
  return apiFetch<LogEntry[]>(`/api/log?${params}`);
}
