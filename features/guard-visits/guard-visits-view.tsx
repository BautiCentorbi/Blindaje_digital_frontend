"use client";

import { useMemo, useState } from "react";
import { VISITS_PAGE_SIZE } from "@/lib/api/visits";
import type { VisitItem, VisitStatus } from "@/entities/visit/visit";
import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import { AccessButton } from "./access-button";
import { ResidentMovementsCard } from "./resident-movements-card";
import { bySchedule, isAnnounced, isOverstayed } from "@/lib/visits";
import { useNow } from "@/shared/hooks/use-now";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { Notice } from "@/shared/ui/notice";
import { buttonClass } from "@/shared/ui/button-class";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { ThumbBar } from "@/shared/ui/thumb-bar";
import { VisitsUnavailable } from "./visits-unavailable";
import { useVisitSearch } from "./use-visit-search";
import type { VisitFilter } from "./visit-filters";
import { VisitsToolbar } from "./visits-toolbar";
import { VisitsList } from "./visits-list";
import { VisitDetailModal } from "./visit-detail-modal";
import { useGuardVisits } from "./guard-visits-provider";

function isNotGranted(status: VisitStatus) {
  return ["rejected", "expired", "cancelled"].includes(status);
}

function isActiveVisit(visit: VisitItem) {
  return (
    visit.status === "checked_in" ||
    (visit.status === "approved" && !isAnnounced(visit))
  );
}

type GuardVisitsViewProps = {
  /** La administración consulta; registrar es tarea de la guardia. */
  isReadOnly?: boolean;
  initialFilter?: VisitFilter;
};

export function GuardVisitsView({
  isReadOnly = false,
  initialFilter = "all",
}: GuardVisitsViewProps) {
  const now = useNow(60_000);
  const [activeFilter, setActiveFilter] = useState(initialFilter);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const {
    visits,
    hasMore,
    isLoadingMore,
    loadMore,
    isLive,
    isLoaded,
    isLoading,
    rejectVisit,
    checkInVisit,
    checkOutVisit,
  } = useGuardVisits();

  const search = useVisitSearch(searchTerm);

  const searchedVisits = useMemo(() => {
    if (!search.isActive) return visits;
    // Lo encontrado también se mantiene al día si la visita está entre las cargadas.
    return search.found.map(
      (item) => visits.find(({ id }) => id === item.id) ?? item,
    );
  }, [visits, search.isActive, search.found]);

  const filteredVisits = useMemo(() => {
    if (activeFilter === "all") return searchedVisits;
    if (activeFilter === "announced") {
      return searchedVisits.filter(isAnnounced).sort(bySchedule);
    }
    if (activeFilter === "active") {
      return searchedVisits.filter(isActiveVisit);
    }
    if (activeFilter === "overstayed") {
      return searchedVisits.filter((visit) => isOverstayed(visit, now));
    }
    if (activeFilter === "rejected") {
      return searchedVisits.filter((visit) => isNotGranted(visit.status));
    }
    return searchedVisits.filter((visit) => visit.status === activeFilter);
  }, [searchedVisits, activeFilter, now]);

  const counts = useMemo(
    () => ({
      pending: visits.filter((visit) => visit.status === "pending").length,
      announced: visits.filter(isAnnounced).length,
      active: visits.filter(isActiveVisit).length,
      overstayed: visits.filter((visit) => isOverstayed(visit, now)).length,
    }),
    [visits, now],
  );

  const selectedVisit =
    [...visits, ...search.found].find(({ id }) => id === selectedVisitId) ??
    null;

  return (
    <>
      <section className="space-y-4 lg:space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl text-sm text-muted">
            {isReadOnly
              ? "Quién está adentro, quién viene y quién autorizó cada ingreso."
              : "Leé el DNI de quien llega o se va. Si hace falta, se pide la autorización de la casa."}
          </p>

          {isReadOnly ? null : (
            <ThumbBar className="shrink-0">
              <AccessButton className="md:px-8" />
              <GuardNoteButton isSecondary />
            </ThumbBar>
          )}
        </div>

        {!isLive ? (
          <Notice tone="offline">
            Sin conexión en vivo. Reintentando: los datos pueden estar
            desactualizados.
          </Notice>
        ) : null}

        {counts.overstayed > 0 && activeFilter !== "overstayed" ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-wait-soft px-4 py-3 text-sm text-wait"
          >
            <p className="font-semibold">
              {counts.overstayed === 1
                ? "Una visita lleva más de 12 horas adentro."
                : `${counts.overstayed} visitas llevan más de 12 horas adentro.`}{" "}
              Puede faltar registrar la salida.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setActiveFilter("overstayed");
              }}
              className={buttonClass("highlight", "", "sm")}
            >
              Revisar
            </button>
          </div>
        ) : null}

        <div className="grid items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            <VisitsToolbar
              activeFilter={activeFilter}
              searchTerm={searchTerm}
              onChangeFilter={setActiveFilter}
              onChangeSearch={setSearchTerm}
              // Sin la lista no se sabe cuántas hay: no se muestran ceros.
              counts={isLoaded || visits.length > 0 ? counts : {}}
            />

            {search.error ? (
              <Notice tone="error">{search.error}</Notice>
            ) : null}
            {search.found.length === VISITS_PAGE_SIZE ? (
              <p className="text-sm text-muted">
                Hay muchas coincidencias: estas son las más recientes. Escribí
                algo más para encontrar otra.
              </p>
            ) : null}

            {/* Adonde va el foco cuando la fila en la que se estaba deja de estar. */}
            <div role="region" aria-label="Lista de visitas" data-focus-home>
              {search.isSearching ? (
                <p role="status" className="text-sm text-muted">
                  Buscando...
                </p>
              ) : !isLoaded && !search.isActive && visits.length === 0 ? (
                <div className="flow-root rounded-card bg-surface px-4 pb-4 shadow-card">
                  {isLoading ? (
                    <SkeletonRows label="Cargando visitas..." rows={3} />
                  ) : (
                    <VisitsUnavailable />
                  )}
                </div>
              ) : (
                <VisitsList
                  visits={filteredVisits}
                  isReadOnly={isReadOnly}
                  activeFilter={activeFilter}
                  onReject={rejectVisit}
                  onCheckIn={checkInVisit}
                  onCheckOut={checkOutVisit}
                  onView={setSelectedVisitId}
                />
              )}
            </div>

            {hasMore && !search.isActive ? (
              <LoadMoreButton isLoading={isLoadingMore} onClick={loadMore} />
            ) : null}
          </div>

          <ResidentMovementsCard />
        </div>
      </section>

      {selectedVisit ? (
        <VisitDetailModal
          key={selectedVisit.id}
          visit={selectedVisit}
          onClose={() => setSelectedVisitId(null)}
        />
      ) : null}
    </>
  );
}

