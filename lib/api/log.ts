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
  | "RESIDENT_EXITED"
  | "GUARD_NOTE";

export type LogEntry = {
  id: number;
  type: LogType;
  occurredAt: string;
  visitId: number | null;
  /** Visitante o residente del que habla el registro; vacío en las novedades. */
  personName: string | null;
  residence: string | null;
  unit: string | null;
  vehiclePlate: string | null;
  companionCount: number;
  /** Nota del pedido o de la respuesta, o el texto de la novedad. */
  note: string | null;
  /** Vacío si lo hizo el sistema. */
  actorName: string | null;
  actorRole: string | null;
};

export type LogGroup = "access" | "requests" | "notes";

/** Registros por página; si llegan menos, no hay más. */
export const LOG_PAGE_SIZE = 50;

const ACCESS: LogType[] = [
  "VISIT_ENTERED",
  "VISIT_EXITED",
  "RESIDENT_ENTERED",
  "RESIDENT_EXITED",
];

function groupOf(type: LogType): LogGroup {
  if (type === "GUARD_NOTE") return "notes";
  return ACCESS.includes(type) ? "access" : "requests";
}

/** Mismo criterio que usa la API, para los registros que llegan en vivo. */
export const isInGroup = (entry: LogEntry, group?: LogGroup) =>
  !group || groupOf(entry.type) === group;

export const addGuardNote = (note: string) =>
  apiFetch<LogEntry>("/api/log/notes", {
    method: "POST",
    body: JSON.stringify({ note }),
  });

/** De lo más nuevo a lo más viejo, a partir del registro `before`. */
export function fetchLog(group?: LogGroup, before?: number) {
  const params = new URLSearchParams();
  if (group) params.set("group", group);
  if (before) params.set("before", String(before));
  return apiFetch<LogEntry[]>(`/api/log?${params}`);
}
