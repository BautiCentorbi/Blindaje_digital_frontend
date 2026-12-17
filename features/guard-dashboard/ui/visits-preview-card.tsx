"use client";

import Link from "next/link";
import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { bySchedule, formatSchedule, isAnnounced } from "@/lib/visits";

const MAX_VISITS = 4;

/** Primero quien espera en la puerta, después lo anunciado y al final quien ya entró. */
function getPriority(visit: VisitItem) {
  if (visit.status === "approved" && !isAnnounced(visit)) return 0;
  return ["pending", "approved", "checked_in"].indexOf(visit.status) + 1;
}

export function VisitsPreviewCard() {
  const { visits: allVisits } = useGuardVisits();
  const openVisits = allVisits
    .filter(({ status }) =>
      ["pending", "approved", "checked_in"].includes(status),
    )
    .sort(
      (left, right) =>
        getPriority(left) - getPriority(right) || bySchedule(left, right),
    );
  const visits = openVisits.slice(0, MAX_VISITS);

  return (
    <article className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#6D28D9]">Visitas</p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#18181b]">
            En curso y por llegar
          </h3>
        </div>

        <Link
          href="/guardia/visitas"
          className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-[#6D28D9] transition hover:text-violet-800"
        >
          {openVisits.length > MAX_VISITS
            ? `Ver las ${openVisits.length}`
            : "Ver visitas"}
        </Link>
      </div>

      <div className="mt-5 space-y-3">
        {visits.map((visit) => (
          <div
            key={visit.id}
            className="rounded-2xl border border-[#efeff4] bg-[#fafafe] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#1f1f24]">
                  {visit.visitorName}
                </p>
                <p className="mt-1 text-sm text-[#666670]">
                  {visit.residentName}, {visit.destination}
                </p>
              </div>

              <span className={getVisitStatusClass(visit.status)}>
                {getVisitStatusLabel(visit.status)}
              </span>
            </div>

            <div className="mt-3 text-xs text-[#7b7b86]">
              Fecha: {formatSchedule(visit)}
            </div>
          </div>
        ))}
        {visits.length === 0 ? (
          <p className="text-sm text-[#666670]">No hay visitas abiertas.</p>
        ) : null}
      </div>
    </article>
  );
}

function getVisitStatusClass(status: VisitItem["status"]) {
  if (status === "pending") {
    return "rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700";
  }

  if (status === "approved") {
    return "rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700";
  }

  if (status === "checked_in") {
    return "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700";
  }

  if (status === "checked_out") {
    return "rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700";
  }

  return "rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700";
}

function getVisitStatusLabel(status: VisitItem["status"]) {
  if (status === "pending") return "Pendiente";
  if (status === "approved") return "Autorizada";
  if (status === "checked_in") return "En sitio";
  if (status === "checked_out") return "Finalizada";
  if (status === "expired") return "Vencida";
  if (status === "cancelled") return "Cancelada";
  return "Rechazada";
}
