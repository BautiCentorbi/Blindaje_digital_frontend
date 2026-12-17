"use client";

import { useMemo, useState } from "react";
import { VISITS_PAGE_SIZE } from "@/lib/api/visits";
import type { VisitItem, VisitStatus } from "@/lib/mocks/visits.mock";
import { AUTOMATIC_DETECTIONS } from "@/lib/features";
import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import { AccessButton } from "./access-button";
import { ResidentMovementsCard } from "./resident-movements-card";
import { bySchedule, isAnnounced, isOverstayed } from "@/lib/visits";
import { useNow } from "@/shared/hooks/use-now";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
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
  const [residentMovementsVersion, setResidentMovementsVersion] = useState(0);
  const [activeFilter, setActiveFilter] = useState(initialFilter);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const {
    visits,
    hasMore,
    isLoadingMore,
    loadMore,
    isLive,
    pendingDetectionsCount,
    openDetectionsModal,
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

  function handleView(visitId: string) {
    setSelectedVisitId(visitId);
    setIsVisitModalOpen(true);
  }

  const selectedVisit =
    [...visits, ...search.found].find(({ id }) => id === selectedVisitId) ??
    null;

  return (
    <>
      <section className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#6D28D9]">
              {isReadOnly ? "Consulta" : "Módulo operativo"}
            </p>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[#18181b]">
              Visitas y accesos
            </h2>
            <p className="max-w-3xl text-sm leading-6 text-[#666670]">
              {isReadOnly
                ? "Quién está adentro, quién viene y quién autorizó cada ingreso."
                : "Leé el DNI de quien llega o se va. Si hace falta, se pide la autorización de la casa."}
            </p>
          </div>

          {isReadOnly ? null : (
          <div className="flex flex-wrap gap-2">
            <AccessButton
              onResidentMoved={() =>
                setResidentMovementsVersion((version) => version + 1)
              }
            />
            <GuardNoteButton isSecondary />

            {AUTOMATIC_DETECTIONS ? (
            <button
              type="button"
              onClick={openDetectionsModal}
              className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-medium text-[#6D28D9] transition hover:bg-violet-100"
            >
              Registro automático
              <span className="rounded-full bg-white px-2 py-0.5 text-xs">
                {pendingDetectionsCount}
              </span>
            </button>
            ) : null}
          </div>
          )}
        </div>

        {!isLive ? (
          <p
            role="status"
            className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
          >
            Sin conexión en vivo. Reintentando: los datos pueden estar
            desactualizados.
          </p>
        ) : null}

        {counts.overstayed > 0 && activeFilter !== "overstayed" ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <p className="font-medium">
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
              className="min-h-11 rounded-2xl border border-amber-300 bg-white px-4 font-medium transition hover:bg-amber-100"
            >
              Revisar
            </button>
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            <VisitsToolbar
              activeFilter={activeFilter}
              searchTerm={searchTerm}
              onChangeFilter={setActiveFilter}
              onChangeSearch={setSearchTerm}
              counts={counts}
            />

            {search.error ? (
              <p role="alert" className="text-sm font-medium text-red-700">
                {search.error}
              </p>
            ) : null}
            {search.found.length === VISITS_PAGE_SIZE ? (
              <p className="text-sm text-[#666670]">
                Hay muchas coincidencias: estas son las más recientes. Escribí
                algo más para encontrar otra.
              </p>
            ) : null}

            {search.isSearching ? (
              <p role="status" className="text-sm text-[#666670]">
                Buscando...
              </p>
            ) : (
            <VisitsList
              visits={filteredVisits}
              isReadOnly={isReadOnly}
              activeFilter={activeFilter}
              onReject={rejectVisit}
              onCheckIn={checkInVisit}
              onCheckOut={checkOutVisit}
              onView={handleView}
            />
            )}

            {hasMore && !search.isActive ? (
              <LoadMoreButton isLoading={isLoadingMore} onClick={loadMore} />
            ) : null}
          </div>

          <div className="space-y-4">
            <ResidentMovementsCard key={residentMovementsVersion} />

            <div className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
              <p className="text-sm font-medium text-[#6D28D9]">Resumen</p>
              <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#18181b]">
                Estado operativo
              </h3>

              <div className="mt-5 grid gap-3">
                <SummaryItem label="Anunciadas" value={counts.announced} />
                <SummaryItem label="Pendientes" value={counts.pending} />
                <SummaryItem label="Activas" value={counts.active} />
              </div>
            </div>

            {isReadOnly ? null : (
            <div className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
              <p className="text-sm font-medium text-[#6D28D9]">Cómo se ingresa</p>
              <p className="mt-3 text-sm leading-6 text-[#666670]">
                Las visitas anunciadas ya tienen la autorización de la casa:
                compará los datos y registrá el ingreso. A las demás las tiene
                que autorizar la residencia en el momento.
              </p>
            </div>
            )}
          </div>
        </div>
      </section>

      <VisitDetailModal
        open={isVisitModalOpen}
        visit={selectedVisit}
        onClose={() => setIsVisitModalOpen(false)}
      />
    </>
  );
}

function SummaryItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#efeff4] bg-[#fafafe] p-4">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8b8b97]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
        {value}
      </p>
    </div>
  );
}
