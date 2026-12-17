import type { VisitorHistory } from "@/lib/api/visits";
import { formatUnit } from "@/lib/units";
import type { VisitItem } from "@/lib/mocks/visits.mock";

/** Igual que en la API: una autorización sirve 12 horas antes y después de la hora prevista. */
const ENTRY_WINDOW_MS = 12 * 60 * 60_000;

export const onlyDigits = (value: string) => value.replace(/\D/g, "");
export const MAX_NOTE_LENGTH = 200;

/** Igual que en la API: las notas quedan en la bitácora, que no guarda DNI. */
export const findNoteProblem = (note: string) =>
  /(?<!\d)\d{1,2}[.\s]?\d{3}[.\s]?\d{3}(?!\d)/.test(note)
    ? "No escribas un DNI en la nota."
    : null;

export const isValidDocument = (value: string) =>
  /^\d{7,8}$/.test(onlyDigits(value));

/** La cargó la propia residencia y todavía no llegó. */
export const isAnnounced = (visit: VisitItem) =>
  visit.status === "approved" && !visit.registeredByGuard;

export const isClosed = ({ status }: VisitItem) =>
  ["checked_out", "rejected", "expired", "cancelled"].includes(status);

export const isTooEarly = ({ scheduledAt }: VisitItem) =>
  scheduledAt !== undefined &&
  new Date(scheduledAt).getTime() - ENTRY_WINDOW_MS > Date.now();

export const bySchedule = (left: VisitItem, right: VisitItem) =>
  (left.scheduledAt ?? "").localeCompare(right.scheduledAt ?? "");

/** A partir de acá se avisa que falta registrar la salida. */
const OVERSTAY_MS = 12 * 60 * 60_000;

/** Sigue figurando adentro después de 12 horas: puede que nadie haya anotado la salida. */
export const isOverstayed = (visit: VisitItem, now: number) =>
  visit.status === "checked_in" &&
  visit.entryTime !== undefined &&
  now - new Date(visit.entryTime).getTime() >= OVERSTAY_MS;

const RELATIVE_DAYS: Record<number, string> = {
  [-1]: "ayer",
  0: "hoy",
  1: "mañana",
};

function formatDay(date: Date) {
  for (const [offset, label] of Object.entries(RELATIVE_DAYS)) {
    const day = new Date();
    day.setDate(day.getDate() + Number(offset));
    if (date.toDateString() === day.toDateString()) return label;
  }
  return date.toLocaleDateString("es-AR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** Por ejemplo "hoy 15:30", "ayer 09:00" o "jue, 18 dic 20:00". */
export function formatMoment(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${formatDay(date)} ${time}`;
}

export const formatSchedule = (visit: VisitItem) =>
  visit.scheduledAt ? formatMoment(visit.scheduledAt) : visit.expectedTime;

/** Por ejemplo "45 min", "3 h 10 min" o "2 días 4 h". */
export function formatElapsed(iso: string, now: number) {
  const total = Math.max(
    0,
    Math.floor((now - new Date(iso).getTime()) / 60_000),
  );
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;

  if (days > 0) {
    return [`${days} ${days === 1 ? "día" : "días"}`, hours && `${hours} h`]
      .filter(Boolean)
      .join(" ");
  }
  return (
    [hours && `${hours} h`, minutes && `${minutes} min`]
      .filter(Boolean)
      .join(" ") || "menos de 1 min"
  );
}

/** Cuántas veces ya ingresó esa persona. */
export function describeHistory({ entryCount, lastEntry }: VisitorHistory) {
  if (!lastEntry) return "Es la primera vez que ingresa.";
  const times = entryCount === 1 ? "una vez" : `${entryCount} veces`;
  return `Ya ingresó ${times}. La última, ${formatMoment(lastEntry.entryTime)}, a ${lastEntry.unit ? formatUnit(lastEntry.unit) : lastEntry.residence}.`;
}
