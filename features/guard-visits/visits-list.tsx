"use client";

import type { VehicleEntry } from "@/lib/api/visits";
import type { VisitItem } from "@/entities/visit/visit";
import { bySchedule, isAnnounced, isClosed } from "@/lib/visits";
import { CalendarSearch } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import { VisitCard } from "./visit-card";
import type { VisitFilter } from "./visit-filters";

type VisitsListProps = {
  isReadOnly?: boolean;
  visits: VisitItem[];
  activeFilter: VisitFilter;
  onReject: (visitId: string, note: string) => Promise<boolean>;
  onCheckIn: (
    visitId: string,
    vehicle?: VehicleEntry | null,
  ) => Promise<boolean>;
  onCheckOut: (visitId: string) => Promise<boolean>;
  onView: (visitId: string) => void;
};

export function VisitsList({
  isReadOnly,
  visits,
  activeFilter,
  onReject,
  onCheckIn,
  onCheckOut,
  onView,
}: VisitsListProps) {
  if (visits.length === 0) {
    return (
      <div className="flow-root rounded-card bg-surface px-4 pb-4 shadow-card">
        <EmptyState icon={CalendarSearch} title="No hay visitas para mostrar">
          Probá con otro filtro o buscá por nombre, DNI, patente o casa.
        </EmptyState>
      </div>
    );
  }

  if (activeFilter === "all") {
    // Primero lo que requiere atención; después las anunciadas, por orden de llegada.
    const openVisits = [
      ...visits.filter((visit) => !isClosed(visit) && !isAnnounced(visit)),
      ...visits.filter(isAnnounced).sort(bySchedule),
    ];
    const closedVisits = visits.filter(isClosed);

    return (
      <div className="space-y-6">
        {openVisits.length > 0 ? (
          <div className="grid gap-3">
            {openVisits.map((visit) => (
              <VisitCard
                key={visit.id}
                visit={visit}
                isReadOnly={isReadOnly}
                onReject={onReject}
                onCheckIn={onCheckIn}
                onCheckOut={onCheckOut}
                onView={onView}
              />
            ))}
          </div>
        ) : null}

        {closedVisits.length > 0 ? (
          <>
            <ClosedSeparator />
            <div className="grid gap-3">
              {closedVisits.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  isReadOnly={isReadOnly}
                  onReject={onReject}
                  onCheckIn={onCheckIn}
                  onCheckOut={onCheckOut}
                  onView={onView}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {visits.map((visit) => (
        <VisitCard
          key={visit.id}
          visit={visit}
          isReadOnly={isReadOnly}
          onReject={onReject}
          onCheckIn={onCheckIn}
          onCheckOut={onCheckOut}
          onView={onView}
        />
      ))}
    </div>
  );
}

function ClosedSeparator() {
  return (
    <div className="flex items-center gap-4">
      <div className="h-px flex-1 bg-line" />
      <span className="text-sm font-semibold text-muted">
        Cerradas
      </span>
      <div className="h-px flex-1 bg-line" />
    </div>
  );
}
