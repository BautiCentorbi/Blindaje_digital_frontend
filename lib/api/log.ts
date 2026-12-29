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
  | "GUARD_NOTE"
  | "ACCOUNT_CREATED"
  | "ACCOUNT_SUSPENDED"
  | "ACCOUNT_REACTIVATED"
  | "ACCOUNT_DELETED"
  | "ACCOUNT_PASSWORD_RESET"
  | "ACCOUNT_PIN_RESET"
  | "ACCOUNT_UPDATED"
  | "ACCOUNT_OWNER_CHANGED"
  | "TASK_ASSIGNED"
  | "TASK_DONE";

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
  /** En los cambios de cuentas, el tipo de la cuenta afectada. */
  accountRole: string | null;
  /** Novedad que avisa en el teléfono: a la administración o, si la escribió ella, a los guardias. */
  important: boolean;
};

/** "accounts" solo lo ve la administración. */
export type LogGroup = "access" | "requests" | "notes" | "tasks" | "accounts";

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
  if (type.startsWith("TASK_")) return "tasks";
  if (type.startsWith("ACCOUNT_")) return "accounts";
  return ACCESS.includes(type) ? "access" : "requests";
}

/** Mismo criterio que usa la API, para los registros que llegan en vivo. */
export const isInGroup = (entry: LogEntry, group?: LogGroup) =>
  !group || groupOf(entry.type) === group;

/** A quién avisa una novedad de la administración. */
export type NoteRecipient =
  | "NOBODY"
  | "GUARDS"
  | "ALL_RESIDENCES"
  | "RESIDENCE";

export const addGuardNote = (input: {
  note: string;
  /** El personal de la puerta: avisa a la administración. */
  important?: boolean;
  /** Solo la administración. */
  to?: NoteRecipient;
  /** Para las residencias, lo mismo que pide un comunicado. */
  title?: string;
  requestId?: string;
  residentId?: number;
}) =>
  apiFetch<LogEntry>("/api/log/notes", {
    method: "POST",
    body: JSON.stringify(input),
  });

/** De lo más nuevo a lo más viejo, a partir del registro `before`. */
export function fetchLog(group?: LogGroup, before?: number) {
  const params = new URLSearchParams();
  if (group) params.set("group", group);
  if (before) params.set("before", String(before));
  return apiFetch<LogEntry[]>(`/api/log?${params}`);
}
