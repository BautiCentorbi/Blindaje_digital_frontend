"use client";

import { useEffect, useMemo, useState } from "react";
import { DoorOpen, DoorClosed, Eye, XCircle } from "lucide-react";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { formatSchedule, isAnnounced, isTooEarly } from "@/lib/visits";
import { ExpiryCountdown } from "@/shared/ui/expiry-countdown";
import { VisitCompareDialog } from "./visit-compare-dialog";
import { VisitStatusBadge } from "./visit-status-badge";

type VisitCardProps = {
  visit: VisitItem;
  onReject: (visitId: string) => Promise<boolean>;
  onCheckIn: (visitId: string) => Promise<boolean>;
  onCheckOut: (visitId: string) => Promise<boolean>;
  onView: (visitId: string) => void;
};

export function VisitCard({
  visit,
  onReject,
  onCheckIn,
  onCheckOut,
  onView,
}: VisitCardProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const announced = isAnnounced(visit);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    if (visit.status !== "checked_in" || !visit.horaIngreso) return;

    const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, [visit.status, visit.horaIngreso]);

  const permanencia = useMemo(() => {
    if (visit.status !== "checked_in" || !visit.horaIngreso) return null;
    return formatElapsedTime(visit.horaIngreso, currentTime);
  }, [currentTime, visit.horaIngreso, visit.status]);

  async function run(action: (visitId: string) => Promise<boolean>) {
    setIsBusy(true);
    await action(visit.id);
    setIsBusy(false);
  }

  return (
    <article className="rounded-[24px] border border-[#e7e7ee] bg-white p-4 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-[#18181b]">
            {visit.visitorName}
          </h3>
          <p className="mt-1 text-sm text-[#666670]">
            {visit.residentName} · {visit.destination}
          </p>
        </div>

        <VisitStatusBadge status={visit.status} />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#666670]">
        <span>DNI: {visit.documentId}</span>
        <span>
          {announced ? "Llega" : "Fecha"}: {formatSchedule(visit)}
        </span>
        <span>Patente: {visit.vehiclePlate ?? "—"}</span>
      </div>

      {visit.decidedBy ? (
        <p className="mt-3 text-sm font-medium text-[#1f1f24]">
          {visit.status === "rejected"
            ? "Rechazó"
            : announced
              ? "Anunció"
              : "Autorizó"}
          :{" "}
          {visit.decidedBy}
        </p>
      ) : null}

      {visit.status === "expired" ? (
        <p className="mt-3 text-sm font-medium text-[#4f4f59]">
          {visit.decidedBy
            ? "La persona no llegó y la autorización venció."
            : "Nadie de la residencia respondió a tiempo. Para insistir, cargá un ingreso nuevo."}
        </p>
      ) : null}

      {visit.status === "checked_in" && visit.horaIngreso ? (
        <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-3 py-2 text-sm text-emerald-900">
          <p className="font-medium">En el predio desde las {visit.horaIngreso}</p>
          <p className="mt-1 text-emerald-800/80">
            Tiempo en propiedad: {permanencia ?? "Calculando..."}
          </p>
        </div>
      ) : null}

      {visit.status === "checked_out" && visit.horaIngreso && visit.horaSalida ? (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
          <p>
            <span className="font-medium">Ingreso:</span> {visit.horaIngreso}
          </p>
          <p className="mt-1">
            <span className="font-medium">Salida:</span> {visit.horaSalida}
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onView(visit.id)}
          className="inline-flex items-center gap-2 rounded-2xl border border-[#e4e4ea] bg-white px-3 py-2 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
        >
          <Eye className="h-4 w-4" />
          Detalle
        </button>

        {visit.status === "pending" ? (
          <>
            <span className="inline-flex items-center rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
              Esperando a la residencia.&nbsp;
              {visit.expiresAt ? (
                <ExpiryCountdown expiresAt={visit.expiresAt} />
              ) : null}
            </span>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => run(onReject)}
              className="inline-flex disabled:opacity-60 items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
            >
              <XCircle className="h-4 w-4" />
              Rechazar
            </button>
          </>
        ) : null}

        {announced ? (
          isTooEarly(visit) ? (
            <span className="inline-flex items-center px-1 py-2 text-sm text-[#666670]">
              Todavía no es el día
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setIsComparing(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-sky-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-800"
            >
              <DoorOpen className="h-4 w-4" />
              Llegó: comparar datos
            </button>
          )
        ) : null}

        {visit.status === "approved" && !announced ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => run(onCheckIn)}
            className="inline-flex disabled:opacity-60 items-center gap-2 rounded-2xl bg-sky-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-700"
          >
            <DoorOpen className="h-4 w-4" />
            Validar ingreso
          </button>
        ) : null}

        {visit.status === "checked_in" ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => run(onCheckOut)}
            className="inline-flex disabled:opacity-60 items-center gap-2 rounded-2xl bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
          >
            <DoorClosed className="h-4 w-4" />
            Registrar salida
          </button>
        ) : null}
      </div>

      {isComparing ? (
        <VisitCompareDialog
          visit={visit}
          onConfirm={() => onCheckIn(visit.id)}
          onClose={() => setIsComparing(false)}
        />
      ) : null}
    </article>
  );
}

function formatElapsedTime(horaIngreso: string, now: number) {
  const [hours, minutes] = horaIngreso.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null;
  }

  const ingreso = new Date(now);
  ingreso.setHours(hours, minutes, 0, 0);

  if (ingreso.getTime() > now) {
    ingreso.setDate(ingreso.getDate() - 1);
  }

  const diffInMinutes = Math.max(
    0,
    Math.floor((now - ingreso.getTime()) / 60_000),
  );
  const elapsedHours = Math.floor(diffInMinutes / 60);
  const elapsedMinutes = diffInMinutes % 60;

  if (elapsedHours === 0) {
    return `${elapsedMinutes} min`;
  }

  if (elapsedMinutes === 0) {
    return `${elapsedHours} h`;
  }

  return `${elapsedHours} h ${elapsedMinutes} min`;
}
