import type { VisitItem } from "@/lib/mocks/visits.mock";

/** Igual que en la API: una autorización sirve 12 horas antes y después de la hora prevista. */
const ENTRY_WINDOW_MS = 12 * 60 * 60_000;

export const onlyDigits = (value: string) => value.replace(/\D/g, "");
export const isValidDocument = (value: string) =>
  /^\d{7,8}$/.test(onlyDigits(value));

/** La cargó la propia residencia y todavía no llegó. */
export const isAnnounced = (visit: VisitItem) =>
  visit.status === "approved" && !visit.registeredByGuard;

export const isTooEarly = ({ scheduledAt }: VisitItem) =>
  scheduledAt !== undefined &&
  new Date(scheduledAt).getTime() - ENTRY_WINDOW_MS > Date.now();

export const bySchedule = (left: VisitItem, right: VisitItem) =>
  (left.scheduledAt ?? "").localeCompare(right.scheduledAt ?? "");

/** Por ejemplo "hoy 15:30", "mañana 09:00" o "jue, 18 dic 20:00". */
export function formatSchedule(visit: VisitItem) {
  if (!visit.scheduledAt) return visit.expectedTime;

  const date = new Date(visit.scheduledAt);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const day =
    date.toDateString() === new Date().toDateString()
      ? "hoy"
      : date.toDateString() === tomorrow.toDateString()
        ? "mañana"
        : date.toLocaleDateString("es-AR", {
            weekday: "short",
            day: "numeric",
            month: "short",
          });
  return `${day} ${visit.expectedTime}`;
}
