"use client";

import Link from "next/link";
import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";
import type { VisitFilter } from "@/features/guard-visits/visit-filters";
import { isAnnounced, isOverstayed } from "@/lib/visits";
import { useNow } from "@/shared/hooks/use-now";

/** Cómo está el barrio en este momento. */
export function LiveVisitsTiles() {
  const { visits } = useGuardVisits();
  const now = useNow(60_000);
  const today = new Date(now).toDateString();
  const overstayed = visits.filter((visit) => isOverstayed(visit, now)).length;

  const tiles: {
    label: string;
    value: number;
    filter: VisitFilter;
    needsAttention?: boolean;
  }[] = [
    {
      label: "Visitas adentro",
      value: visits.filter(({ status }) => status === "checked_in").length,
      filter: "active",
    },
    {
      label: "Esperan respuesta",
      value: visits.filter(({ status }) => status === "pending").length,
      filter: "pending",
    },
    {
      label: "Anunciadas para hoy",
      value: visits.filter(
        (visit) =>
          isAnnounced(visit) &&
          visit.scheduledAt !== undefined &&
          new Date(visit.scheduledAt).toDateString() === today,
      ).length,
      filter: "announced",
    },
    {
      label: "Más de 12 h adentro",
      value: overstayed,
      filter: "overstayed",
      needsAttention: overstayed > 0,
    },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {tiles.map(({ label, value, filter, needsAttention }) => (
        <li key={label}>
          <Link
            href={`/administracion/visitas?filtro=${filter}`}
            className={[
              "flex h-full flex-col justify-between rounded-[24px] border p-4 transition sm:p-5",
              needsAttention
                ? "border-amber-300 bg-amber-50 hover:border-amber-400"
                : "border-[#e7e7ee] bg-white hover:border-violet-300",
            ].join(" ")}
          >
            <span className="text-sm text-[#4f4f59]">{label}</span>
            <span className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-[#18181b]">
              {value}
            </span>
            {needsAttention ? (
              <span className="mt-1 text-sm font-medium text-amber-900">
                Revisar si ya salieron
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
