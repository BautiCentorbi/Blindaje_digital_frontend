"use client";

import { useState } from "react";
import Link from "next/link";
import { BellRing, CalendarClock, History, ShieldCheck } from "lucide-react";
import {
  approveVisit,
  cancelVisit,
  fetchOwnVisits,
  rejectVisit,
} from "@/lib/api/visits";
import {
  bySchedule,
  findRelatedAnnounced,
  formatSchedule,
  isAnnounced,
  relateVisitors,
} from "@/lib/visits";
import { VisitNotes } from "@/features/guard-visits/visit-notes";
import { VisitStatusBadge } from "@/features/guard-visits/visit-status-badge";
import { RetryVisits } from "@/features/guard-visits/visits-unavailable";
import type { VisitItem } from "@/entities/visit/visit";
import { useFreshIds } from "@/shared/hooks/use-fresh-ids";
import { useLiveVisits } from "@/shared/hooks/use-live-visits";
import { buttonClass } from "@/shared/ui/button-class";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { Notice } from "@/shared/ui/notice";
import { PanelCard } from "@/shared/ui/panel-card";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { ThumbBar } from "@/shared/ui/thumb-bar";
import { NewAnnouncementNotice } from "@/features/announcements/new-announcement-notice";
import { NotificationsCard } from "@/features/household/notifications-card";
import { dismissVisitNotification } from "@/lib/push";
import { getKept, saveKept } from "./kept-announced";
import { VisitRequestCard } from "./visit-request-card";

export function ResidentVisitsView() {
  const {
    visits,
    isLoading,
    isLoaded,
    isLive,
    error,
    clearError,
    getLatest,
    runAction,
    hasMore,
    isLoadingMore,
    loadMore,
  } = useLiveVisits(fetchOwnVisits);

  const requests = visits.filter((visit) => visit.status === "pending");
  // Todo lo autorizado que todavía no entró, lo haya cargado la casa o la guardia.
  const upcoming = visits
    .filter((visit) => visit.status === "approved")
    .sort(bySchedule);
  const others = visits.filter(
    (visit) => visit.status !== "pending" && visit.status !== "approved",
  );
  const freshIds = useFreshIds(
    requests.map(({ id }) => id),
    isLoaded,
  );

  /** La respuesta que no salió: su error va junto a la tarjeta y no arriba. */
  const [failed, setFailed] = useState<VisitItem | null>(null);
  const [kept, setKept] = useState(getKept);

  async function answer(
    visit: VisitItem,
    action: typeof approveVisit,
    note: string,
  ) {
    setFailed(null);
    const done = await runAction(() => action(visit.id, note));
    if (done) dismissVisitNotification(visit.id).catch(console.error);
    else setFailed(visit);
    return done;
  }

  const errorNotice = (message: string) => (
    <Notice tone="error">
      <span className="flex flex-wrap items-center justify-between gap-x-3">
        <span>{message}</span>
        <button
          type="button"
          onClick={() => {
            clearError();
            setFailed(null);
          }}
          className="min-h-11 min-w-11 underline"
        >
          Cerrar
        </button>
      </span>
    </Notice>
  );
  // Si el pedido ya no está esperando, no queda tarjeta donde mostrarlo.
  const isFailedGone =
    failed !== null && !requests.some(({ id }) => id === failed.id);

  /** Un pedido de la guardia, ya autorizado, que puede ser de quien se anunció. */
  const findFollowUp = (announced: VisitItem) => {
    const created = announced.createdAt ?? "";
    const answered = kept[announced.id] ?? "";
    const since = answered > created ? answered : created;
    return visits.find(
      (visit) =>
        visit.registeredByGuard &&
        ["approved", "checked_in", "checked_out"].includes(visit.status) &&
        (visit.createdAt ?? "") > since &&
        relateVisitors(announced, visit) !== null,
    );
  };

  /** La respuesta vale para todo lo cargado hasta ahora: solo un pedido posterior vuelve a preguntar. */
  function keep(announcedId: string) {
    // Con la hora del servidor: el reloj del teléfono puede estar corrido.
    const newest = visits
      .map((visit) => visit.createdAt ?? "")
      .sort()
      .at(-1);
    const next = { ...kept, [announcedId]: newest ?? "" };
    saveKept(next);
    setKept(next);
  }

  return (
    // Con `gap` y no con márgenes: la barra fija del teléfono no se corre de su lugar.
    <section className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-4 lg:gap-5">
      {!isLive ? (
        <Notice tone="offline">
          Sin conexión en vivo. Reintentando: puede haber pedidos que todavía no
          ves.
        </Notice>
      ) : null}

      {error && !failed ? errorNotice(error) : null}

      <div aria-live="polite" className="min-w-0">
        <PanelCard
          title="Esperan tu respuesta"
          description="Nadie ingresa hasta que alguien de tu casa lo autorice. Tienen 15 minutos para responder."
          icon={BellRing}
          count={requests.length}
          needsAttention={requests.length > 0}
        >
          {error && failed && isFailedGone ? (
            <div className="mt-4">
              {errorNotice(`${failed.visitorName}: ${error}`)}
            </div>
          ) : null}
          {requests.length > 0 ? (
            <div className="mt-4 space-y-3">
              {requests.map((visit) => (
                <VisitRequestCard
                  key={visit.id}
                  visit={visit}
                  isFresh={freshIds.has(visit.id)}
                  announced={findRelatedAnnounced(visit, visits)}
                  error={
                    error && failed?.id === visit.id ? errorNotice(error) : null
                  }
                  onApprove={(note) => answer(visit, approveVisit, note)}
                  onReject={(note) => answer(visit, rejectVisit, note)}
                />
              ))}
            </div>
          ) : isLoaded ? (
            <EmptyState icon={ShieldCheck} title="No hay visitas esperando">
              Si la guardia registra una, aparece acá al instante.
            </EmptyState>
          ) : isLoading ? (
            <SkeletonRows label="Cargando visitas..." />
          ) : null}
          {/* También con un pedido en vivo: el resto de la lista sigue sin cargar. */}
          {!isLoaded && !isLoading ? (
            <RetryVisits getLatest={getLatest} clearError={clearError} />
          ) : null}
        </PanelCard>
      </div>

      <ThumbBar className="md:w-fit">
        <Link
          href="/residentes/anunciar"
          className={buttonClass("primary", "max-md:flex-1", "lg")}
        >
          Anunciar visita
        </Link>
      </ThumbBar>

      <NewAnnouncementNotice />
      <NotificationsCard hideWhenOn isSecondary />

      <PanelCard
        title="Por llegar"
        description="Con permiso para entrar: la guardia no vuelve a preguntar."
        icon={CalendarClock}
        count={upcoming.length}
      >
        {upcoming.length > 0 ? (
          <ul className="mt-2 divide-y divide-line">
            {upcoming.map((visit) => {
              const followUp = isAnnounced(visit)
                ? findFollowUp(visit)
                : undefined;
              return (
                <UpcomingRow
                  key={visit.id}
                  visit={visit}
                  followUp={followUp}
                  onKeep={() => keep(visit.id)}
                  onCancel={() => {
                    setFailed(null);
                    return runAction(() => cancelVisit(visit.id));
                  }}
                />
              );
            })}
          </ul>
        ) : isLoaded ? (
          <EmptyState icon={CalendarClock} title="No hay visitas por llegar">
            Si esperás a alguien, anuncialo: la guardia lo deja pasar sin
            llamarte.
          </EmptyState>
        ) : (
          <p className="mt-3 text-sm text-muted">
            {isLoading ? "Cargando..." : "La lista todavía no cargó."}
          </p>
        )}
      </PanelCard>

      {others.length > 0 ? (
        <PanelCard
          title="Otras visitas"
          description="Las que están adentro y las que ya terminaron."
          icon={History}
        >
          <ul className="mt-2 divide-y divide-line">
            {others.map((visit) => (
              <VisitRow key={visit.id} visit={visit} />
            ))}
          </ul>
          {hasMore ? (
            <div className="mt-3">
              <LoadMoreButton
                isLoading={isLoadingMore}
                onClick={() => {
                  setFailed(null);
                  loadMore();
                }}
              />
            </div>
          ) : null}
        </PanelCard>
      ) : null}
    </section>
  );
}

function UpcomingRow({
  visit,
  followUp,
  onKeep,
  onCancel,
}: {
  visit: VisitItem;
  /** Otro ingreso ya autorizado de quien puede ser la misma persona. */
  followUp?: VisitItem;
  onKeep: () => void;
  onCancel: () => Promise<boolean>;
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  async function handleCancel() {
    setIsBusy(true);
    await onCancel();
    setIsBusy(false);
    setIsConfirming(false);
  }

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="wrap-anywhere text-lg font-semibold text-ink">
            {visit.visitorName}
          </p>
          <p className="mt-0.5 text-sm text-body">
            Llega {formatSchedule(visit)}
          </p>
          <p className="mt-0.5 wrap-anywhere text-sm text-muted">
            Autorizó: {visit.decidedBy}
          </p>
        </div>
        {isConfirming || followUp ? null : (
          <button
            type="button"
            onClick={() => setIsConfirming(true)}
            className={buttonClass("danger", "", "sm")}
          >
            Cancelar
          </button>
        )}
      </div>
      <VisitNotes visit={visit} />

      {followUp && !isConfirming ? (
        <div className="mt-3 rounded-control bg-wait-soft p-3">
          <p className="wrap-anywhere text-base font-semibold text-wait">
            {followUp.visitorName}{" "}
            {followUp.status === "approved"
              ? "ya tiene otro ingreso autorizado"
              : "ya ingresó"}
            . ¿Esta visita sigue en pie?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onKeep}
              className={buttonClass("highlight")}
            >
              Sigue en pie
            </button>
            <button
              type="button"
              onClick={() => setIsConfirming(true)}
              className={buttonClass("danger")}
            >
              Cancelarla
            </button>
          </div>
        </div>
      ) : null}

      {isConfirming ? (
        <div className="mt-3">
          <p className="wrap-anywhere text-base text-ink">
            La guardia ya no va a dejar pasar a {visit.visitorName}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleCancel}
              className={buttonClass("dangerConfirm")}
            >
              Cancelar la visita
            </button>
            <button
              type="button"
              onClick={() => {
                // Si venía de la pregunta, mantenerla ya la responde.
                if (followUp) onKeep();
                setIsConfirming(false);
              }}
              className={buttonClass("secondary")}
            >
              Mantenerla
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function VisitRow({ visit }: { visit: VisitItem }) {
  const date = visit.scheduledAt
    ? new Date(visit.scheduledAt).toLocaleDateString("es-AR", {
        day: "numeric",
        month: "short",
      })
    : null;

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="wrap-anywhere text-base font-semibold text-ink">
            {visit.visitorName}
          </p>
          <p className="mt-0.5 text-sm text-body">
            {[date, visit.expectedTime].filter(Boolean).join(", ")}
          </p>
          {visit.decidedBy ? (
            <p className="mt-0.5 wrap-anywhere text-sm text-muted">
              {visit.status === "rejected" ? "Rechazó" : "Autorizó"}:{" "}
              {visit.decidedBy}
            </p>
          ) : null}
        </div>
        <VisitStatusBadge status={visit.status} />
      </div>
      <VisitNotes visit={visit} />
    </li>
  );
}
