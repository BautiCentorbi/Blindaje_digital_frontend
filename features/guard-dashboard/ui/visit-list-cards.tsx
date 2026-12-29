"use client";

import { useState } from "react";
import {
  CalendarClock,
  ChevronRight,
  House,
} from "lucide-react";
import type { VisitItem } from "@/entities/visit/visit";
import { ExitButton } from "@/features/guard-visits/exit-button";
import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";
import { VisitDetailModal } from "@/features/guard-visits/visit-detail-modal";
import { formatElapsed, formatSchedule, isOverstayed } from "@/lib/visits";
import { useFreshIds } from "@/shared/hooks/use-fresh-ids";
import { useNow } from "@/shared/hooks/use-now";
import { buttonClass } from "@/shared/ui/button-class";
import { EmptyState } from "@/shared/ui/empty-state";
import { PanelCard } from "@/shared/ui/panel-card";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { Confirmation, useConfirmation } from "./confirmation";
import { groupOpenVisits } from "./panel-visits";

const MAX_SHOWN = 4;
const VISITS_LINK = { href: "/guardia/visitas", label: "Ver visitas" };

/** Las visitas que están en el predio, con la salida a mano. */
export function InsideCard() {
  const { visits, checkOutVisit } = useGuardVisits();
  const [confirmation, setConfirmation] = useConfirmation();
  const now = useNow(60_000);

  return (
    <PanelCard
      id="adentro"
      title="Visitas adentro"
      description="Registrá la salida cuando se vayan."
      icon={House}
      count={groupOpenVisits(visits).inside.length}
      link={VISITS_LINK}
    >
      <Confirmation message={confirmation} />
      <VisitRows
        visits={groupOpenVisits(visits).inside}
        empty={
          <EmptyState icon={House} title="No hay visitas adentro">
            Al registrar un ingreso aparece acá, con la salida a mano.
          </EmptyState>
        }
        describe={(visit) => {
          if (!visit.entryTime) return "En el predio";
          const elapsed = formatElapsed(visit.entryTime, now);
          return isOverstayed(visit, now) ? (
            <span className="font-semibold text-wait">
              Hace {elapsed}. ¿Falta la salida?
            </span>
          ) : (
            `Hace ${elapsed}`
          );
        }}
        action={(visit, onOpenChange) => (
          <ExitButton
            onOpenChange={onOpenChange}
            visitorName={visit.visitorName}
            onConfirm={() => checkOutVisit(visit.id)}
            onDone={() =>
              setConfirmation(`Salida registrada: ${visit.visitorName}.`)
            }
          />
        )}
      />
    </PanelCard>
  );
}

/** Las que la casa anunció y todavía no llegaron. */
export function ArrivingCard() {
  const { visits } = useGuardVisits();
  const { arriving } = groupOpenVisits(visits);

  return (
    <PanelCard
      id="por-llegar"
      title="Visitas por llegar"
      description="Las anunció la residencia y ya están autorizadas."
      icon={CalendarClock}
      count={arriving.length}
      link={VISITS_LINK}
    >
      <VisitRows
        visits={arriving}
        empty={
          <EmptyState icon={CalendarClock} title="No hay visitas anunciadas">
            Si llega alguien sin anunciar, leé su DNI.
          </EmptyState>
        }
        describe={(visit) => `Llega ${formatSchedule(visit)}`}
      />
    </PanelCard>
  );
}

type VisitRowsProps = {
  visits: VisitItem[];
  empty: React.ReactNode;
  /** El dato que importa en esta lista. */
  describe: (visit: VisitItem) => React.ReactNode;
  action?: (
    visit: VisitItem,
    onOpenChange: (isOpen: boolean) => void,
  ) => React.ReactNode;
};

function VisitRows({ visits, empty, describe, action }: VisitRowsProps) {
  const { visits: all, isLoaded, isLoading } = useGuardVisits();
  const [showsAll, setShowsAll] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);
  /** Filas donde se está haciendo algo: se ven aunque pasen del corte. */
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const freshIds = useFreshIds(
    visits.map(({ id }) => id),
    isLoaded,
  );
  const viewing = all.find(({ id }) => id === viewingId);

  return (
    <>
      {!isLoaded && visits.length === 0 ? (
        isLoading ? (
          <SkeletonRows label="Cargando visitas..." />
        ) : (
          <p className="mt-4 text-sm text-muted">Sin datos por ahora.</p>
        )
      ) : visits.length === 0 ? (
        empty
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {(showsAll
            ? visits
            : visits.filter(
                ({ id }, index) => index < MAX_SHOWN || busyIds.includes(id),
              )
          ).map((visit) => (
            <li
              key={visit.id}
              className={`flex flex-col gap-2 py-2 sm:flex-row sm:flex-wrap sm:items-center ${freshIds.has(visit.id) ? "animate-new" : ""}`}
            >
              <button
                type="button"
                aria-label={`Detalle de ${visit.visitorName}`}
                onClick={() => setViewingId(visit.id)}
                className="group flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-control px-2 py-1 text-left transition hover:bg-subtle active:scale-[0.99]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block wrap-anywhere text-base font-semibold text-ink">
                    {visit.visitorName}
                  </span>
                  <span className="block wrap-anywhere text-sm text-muted">
                    {visit.destination} · {visit.residentName}
                  </span>
                  <span className="block text-sm font-medium text-body">
                    {describe(visit)}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="h-5 w-5 shrink-0 text-muted transition group-hover:translate-x-0.5"
                />
              </button>
              {action?.(visit, (isOpen) =>
                setBusyIds((ids) =>
                  isOpen
                    ? [...ids, visit.id]
                    : ids.filter((id) => id !== visit.id),
                ),
              )}
            </li>
          ))}
        </ul>
      )}
      {visits.length > MAX_SHOWN ? (
        <button
          type="button"
          aria-expanded={showsAll}
          onClick={() => setShowsAll((shown) => !shown)}
          className={buttonClass("ghost", "mt-2 w-full", "sm")}
        >
          {showsAll ? "Mostrar menos" : `Mostrar las ${visits.length}`}
        </button>
      ) : null}
      {viewing ? (
        <VisitDetailModal
          key={viewing.id}
          visit={viewing}
          onClose={() => setViewingId(null)}
        />
      ) : null}
    </>
  );
}
