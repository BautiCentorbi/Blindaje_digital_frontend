"use client";

import { BellRing, CalendarClock, House, type LucideIcon } from "lucide-react";
import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";
import { isOverstayed } from "@/lib/visits";
import { useNow } from "@/shared/hooks/use-now";
import { groupOpenVisits } from "./panel-visits";

type Tile = {
  label: string;
  value: number;
  detail: string;
  href: string;
  icon: LucideIcon;
  /** Hay algo para hacer. */
  needsAttention?: boolean;
};

/** Cómo está la puerta, de un vistazo. Cada número lleva a su lista. */
export function VisitSummary() {
  const { visits, isLoaded } = useGuardVisits();
  const now = useNow(60_000);
  const { atDoor, unanswered, arriving, inside } = groupOpenVisits(visits);
  const waiting = atDoor.length + unanswered.length;
  const overstayed = inside.filter((visit) => isOverstayed(visit, now)).length;

  const tiles: Tile[] = [
    {
      label: "Esperando",
      value: waiting,
      detail:
        waiting > 0
          ? `${atDoor.length} para entrar, ${unanswered.length} sin respuesta`
          : "Nadie en la puerta",
      href: "#atencion",
      icon: BellRing,
      needsAttention: waiting > 0,
    },
    {
      label: "Por llegar",
      value: arriving.length,
      detail: "Anunciadas por la casa",
      href: "#por-llegar",
      icon: CalendarClock,
    },
    {
      label: "Adentro",
      value: inside.length,
      detail:
        overstayed > 0
          ? `${overstayed} hace más de 12 h`
          : "Visitas en el predio",
      href: "#adentro",
      icon: House,
      needsAttention: overstayed > 0,
    },
  ];

  return (
    <ul className="grid grid-cols-3 gap-2 sm:gap-4">
      {tiles.map(({ label, value, detail, href, icon: Icon, needsAttention }) => (
        <li key={label} className="min-w-0">
          <a
            href={href}
            className={[
              "flex h-full min-h-24 flex-col rounded-card p-3 shadow-card transition hover:shadow-raised active:scale-[0.98] sm:p-5",
              needsAttention
                ? "bg-wait-soft ring-1 ring-inset ring-wait-line"
                : "bg-surface",
            ].join(" ")}
          >
            <span className="flex items-center justify-between gap-2">
              <span
                className={`text-sm font-semibold sm:text-base ${needsAttention ? "text-wait" : "text-body"}`}
              >
                {label}
              </span>
              <Icon
                aria-hidden
                className={`hidden h-5 w-5 shrink-0 sm:block ${needsAttention ? "text-wait" : "text-muted"}`}
              />
            </span>
            {isLoaded ? (
              <>
                <span className="mt-1 text-4xl font-semibold tabular-nums tracking-[-0.04em] text-ink sm:text-5xl">
                  {value}
                </span>
                <span
                  className={`mt-1 hidden text-sm sm:block ${needsAttention ? "text-wait" : "text-muted"}`}
                >
                  {detail}
                </span>
              </>
            ) : (
              <>
                <span className="sr-only">Sin datos todavía</span>
                <span aria-hidden className="mt-2 h-8 w-10 animate-pulse rounded bg-line/70 sm:h-10" />
                <span aria-hidden className="mt-3 hidden h-4 w-3/4 animate-pulse rounded bg-line/70 sm:block" />
              </>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
