"use client";

import type { VehicleEntry } from "@/lib/api/visits";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { bySchedule, isAnnounced, isClosed } from "@/lib/visits";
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
      <div className="rounded-[28px] border border-dashed border-[#dcdce5] bg-white p-10 text-center">
        <p className="text-base font-medium text-[#1f1f24]">
          No hay visitas para mostrar
        </p>
        <p className="mt-2 text-sm text-[#666670]">
          Probá con otro filtro o buscá por nombre, DNI, patente o casa.
        </p>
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
      <div className="h-px flex-1 border-t border-dashed border-[#d9d9e3]" />
      <span className="rounded-full border border-[#e7e7ee] bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-[#8b8b97]">
        Cerradas
      </span>
      <div className="h-px flex-1 border-t border-dashed border-[#d9d9e3]" />
    </div>
  );
}
