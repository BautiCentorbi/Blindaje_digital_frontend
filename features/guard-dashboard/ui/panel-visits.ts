import type { VisitItem } from "@/entities/visit/visit";
import { bySchedule, isAnnounced } from "@/lib/visits";

/** Reparte las visitas abiertas según lo que hay que hacer con cada una. */
export function groupOpenVisits(visits: VisitItem[]) {
  // Primero quien ya puede entrar; después los pedidos, del que vence antes al último.
  const atDoor = visits
    .filter((visit) => visit.status === "approved" && !isAnnounced(visit))
    .sort(bySchedule);
  const unanswered = visits
    .filter(({ status }) => status === "pending")
    .sort((left, right) =>
      (left.expiresAt ?? "").localeCompare(right.expiresAt ?? ""),
    );
  return {
    atDoor,
    unanswered,
    arriving: visits.filter(isAnnounced).sort(bySchedule),
    // La que lleva más tiempo, primero.
    inside: visits
      .filter(({ status }) => status === "checked_in")
      .sort((left, right) =>
        (left.entryTime ?? "").localeCompare(right.entryTime ?? ""),
      ),
  };
}
