import type { VisitorHistory } from "@/lib/api/visits";
import { formatUnit } from "@/lib/units";
import type { VisitItem } from "@/entities/visit/visit";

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

/** "AB 123 CD", "AB-123-CD" y "ab123cd" son la misma patente. */
export const normalizePlate = (plate: string) =>
  plate.toUpperCase().replace(/[\s.-]/g, "");

type Visitor = Pick<VisitItem, "visitorName" | "documentId">;

/** Partículas que comparten muchos apellidos y no identifican a nadie. */
const PARTICLES = new Set(["de", "del", "la", "las", "los", "y"]);

/** Las palabras de un nombre, sin tildes ni mayúsculas. */
const nameWords = (name: string) =>
  new Set(
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .split(/[^\p{L}]+/u)
      .filter((word) => word && !PARTICLES.has(word)),
  );

const countShared = (left: Set<string>, right: Set<string>) =>
  [...left].filter((word) => right.has(word)).length;

/** El mismo nombre, sin importar tildes, mayúsculas ni orden. */
export function isSameName(left: string, right: string) {
  const [first, second] = [nameWords(left), nameWords(right)];
  return first.size === second.size && countShared(first, second) === first.size;
}

/** Un solo error al escribir: un número cambiado, de más o de menos, o dos vecinos invertidos. */
function hasOneTypo(left: string, right: string) {
  if (left === right) return false;
  let at = 0;
  while (left[at] === right[at]) at++;
  return (
    left.slice(at + 1) === right.slice(at + 1) ||
    left.slice(at + 1) === right.slice(at) ||
    left.slice(at) === right.slice(at + 1) ||
    (left[at] === right[at + 1] &&
      left[at + 1] === right[at] &&
      left.slice(at + 2) === right.slice(at + 2))
  );
}

/** Por qué dos visitas pueden ser de la misma persona. */
export type Relation = "same-document" | "similar-document" | "same-name";

/** Solo sirve para avisar: con un DNI que no es idéntico no se registra ningún ingreso. */
export function relateVisitors(
  left: Visitor,
  right: Visitor,
): Relation | null {
  if (left.documentId === right.documentId) return "same-document";
  const shared = countShared(
    nameWords(left.visitorName),
    nameWords(right.visitorName),
  );
  if (shared > 0 && hasOneTypo(left.documentId, right.documentId)) {
    return "similar-document";
  }
  // Nombre y apellido: con una sola palabra en común sería cualquiera.
  return shared >= 2 ? "same-name" : null;
}

const RELATION_ORDER: Relation[] = [
  "same-document",
  "similar-document",
  "same-name",
];

/** Las anunciadas que pueden ser de esa persona, de la más parecida a la menos. */
export const findRelatedAnnounced = (person: Visitor, visits: VisitItem[]) =>
  visits
    .filter(isAnnounced)
    .sort(bySchedule)
    .flatMap((visit) => {
      const relation = relateVisitors(person, visit);
      return relation ? [{ visit, relation }] : [];
    })
    .sort(
      (left, right) =>
        RELATION_ORDER.indexOf(left.relation) -
        RELATION_ORDER.indexOf(right.relation),
    );

export type RelatedVisit = ReturnType<typeof findRelatedAnnounced>[number];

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
