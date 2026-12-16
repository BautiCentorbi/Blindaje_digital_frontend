"use client";

import { approveVisit, fetchOwnVisits, rejectVisit } from "@/lib/api/visits";
import { VisitStatusBadge } from "@/features/guard-visits/visit-status-badge";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { useLiveVisits } from "@/shared/hooks/use-live-visits";
import { NotificationsCard } from "@/features/household/notifications-card";
import { dismissVisitNotification } from "@/lib/push";
import { VisitRequestCard } from "./visit-request-card";

export function ResidentVisitsView() {
  const { visits, isLoading, isLive, error, clearError, runAction } =
    useLiveVisits(fetchOwnVisits);

  const requests = visits.filter((visit) => visit.status === "pending");
  const others = visits.filter((visit) => visit.status !== "pending");

  async function answer(id: string, action: typeof approveVisit) {
    const done = await runAction(() => action(id));
    if (done) dismissVisitNotification(id).catch(console.error);
    return done;
  }

  return (
    <section className="mx-auto max-w-3xl space-y-8">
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
              onApprove={() => answer(visit.id, approveVisit)}
              onReject={() => answer(visit.id, rejectVisit)}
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
        </div>
      ) : null}
    </section>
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
    <li className="flex items-center justify-between gap-3 py-4">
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
    </li>
  );
}
