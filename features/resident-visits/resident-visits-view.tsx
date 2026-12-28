"use client";

import { useState } from "react";
import Link from "next/link";
import {
  approveVisit,
  cancelVisit,
  fetchOwnVisits,
  rejectVisit,
} from "@/lib/api/visits";
import { bySchedule, formatSchedule } from "@/lib/visits";
import { VisitNotes } from "@/features/guard-visits/visit-notes";
import { VisitStatusBadge } from "@/features/guard-visits/visit-status-badge";
import type { VisitItem } from "@/entities/visit/visit";
import { useLiveVisits } from "@/shared/hooks/use-live-visits";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { NewAnnouncementNotice } from "@/features/announcements/new-announcement-notice";
import { NotificationsCard } from "@/features/household/notifications-card";
import { dismissVisitNotification } from "@/lib/push";
import { VisitRequestCard } from "./visit-request-card";

export function ResidentVisitsView() {
  const {
    visits,
    isLoading,
    isLive,
    error,
    clearError,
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

  async function answer(
    id: string,
    action: typeof approveVisit,
    note: string,
  ) {
    const done = await runAction(() => action(id, note));
    if (done) dismissVisitNotification(id).catch(console.error);
    return done;
  }

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <NewAnnouncementNotice />

      {!isLive ? (
        <p
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Sin conexión en vivo. Reintentando: puede haber pedidos que todavía no
          ves.
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="underline">
            Cerrar
          </button>
        </div>
      ) : null}

      <NotificationsCard hideWhenOn />

      <div aria-live="polite">
        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
          Esperan tu respuesta
        </h2>
        <p className="mt-1 text-sm text-[#666670]">
          Nadie ingresa hasta que alguien de tu casa lo autorice. Tienen 15
          minutos para responder.
        </p>

        <div className="mt-4 space-y-3">
          {requests.map((visit) => (
            <VisitRequestCard
              key={visit.id}
              visit={visit}
              onApprove={(note) => answer(visit.id, approveVisit, note)}
              onReject={(note) => answer(visit.id, rejectVisit, note)}
            />
          ))}

          {requests.length === 0 ? (
            <p className="rounded-[24px] border border-dashed border-[#dcdce5] bg-white p-6 text-sm text-[#666670]">
              {isLoading
                ? "Cargando visitas..."
                : "No hay visitas esperando. Si la guardia registra una, aparece acá al instante."}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
            Por llegar
          </h2>
          <Link
            href="/residentes/anunciar"
            className="inline-flex min-h-12 items-center rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700"
          >
            Anunciar visita
          </Link>
        </div>
        {upcoming.length > 0 ? (
          <ul className="mt-3 divide-y divide-[#efeff4] rounded-[24px] border border-[#e7e7ee] bg-white px-4">
            {upcoming.map((visit) => (
              <UpcomingRow
                key={visit.id}
                visit={visit}
                onCancel={() => runAction(() => cancelVisit(visit.id))}
              />
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm leading-6 text-[#666670]">
            Si esperás a alguien, anuncialo: la guardia lo deja pasar sin
            llamarte.
          </p>
        )}
      </div>

      {others.length > 0 ? (
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
            Otras visitas
          </h2>
          <ul className="mt-3 divide-y divide-[#efeff4] rounded-[24px] border border-[#e7e7ee] bg-white px-4">
            {others.map((visit) => (
              <VisitRow key={visit.id} visit={visit} />
            ))}
          </ul>
          {hasMore ? (
            <div className="mt-3">
              <LoadMoreButton isLoading={isLoadingMore} onClick={loadMore} />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function UpcomingRow({
  visit,
  onCancel,
}: {
  visit: VisitItem;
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
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-medium text-[#1f1f24]">
            {visit.visitorName}
          </p>
          <p className="mt-0.5 text-sm text-[#666670]">
            Llega {formatSchedule(visit)}
          </p>
          <p className="mt-0.5 text-sm text-[#4f4f59]">
            Autorizó: {visit.decidedBy}
          </p>
        </div>
        {isConfirming ? null : (
          <button
            type="button"
            onClick={() => setIsConfirming(true)}
            className="min-h-11 text-sm font-medium text-red-700 underline"
          >
            Cancelar
          </button>
        )}
      </div>
      <VisitNotes visit={visit} />

      {isConfirming ? (
        <div className="mt-3">
          <p className="text-sm text-[#1f1f24]">
            La guardia ya no va a dejar pasar a {visit.visitorName}.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleCancel}
              className="min-h-11 rounded-2xl bg-red-700 px-4 text-sm font-medium text-white disabled:opacity-60"
            >
              Cancelar la visita
            </button>
            <button
              type="button"
              onClick={() => setIsConfirming(false)}
              className="min-h-11 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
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
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#1f1f24]">
            {visit.visitorName}
          </p>
          <p className="mt-0.5 text-sm text-[#666670]">
            {[date, visit.expectedTime].filter(Boolean).join(", ")}
          </p>
          {visit.decidedBy ? (
            <p className="mt-0.5 text-sm text-[#4f4f59]">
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
