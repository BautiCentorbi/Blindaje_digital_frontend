"use client";

import { useState } from "react";
import { DoorOpen, DoorClosed, Eye, XCircle } from "lucide-react";
import type { VehicleEntry } from "@/lib/api/visits";
import type { VisitItem } from "@/entities/visit/visit";
import {
  formatElapsed,
  formatMoment,
  formatSchedule,
  isAnnounced,
  isOverstayed,
  isTooEarly,
} from "@/lib/visits";
import { useNow } from "@/shared/hooks/use-now";
import { ExpiryCountdown } from "@/shared/ui/expiry-countdown";
import { RejectForm } from "./reject-form";
import { VisitCompareDialog } from "./visit-compare-dialog";
import { VisitNotes } from "./visit-notes";
import { VisitStatusBadge } from "./visit-status-badge";

type VisitCardProps = {
  visit: VisitItem;
  /** Solo consulta: sin registrar ingresos, salidas ni rechazos. */
  isReadOnly?: boolean;
  onReject: (visitId: string, note: string) => Promise<boolean>;
  onCheckIn: (
    visitId: string,
    vehicle?: VehicleEntry | null,
  ) => Promise<boolean>;
  onCheckOut: (visitId: string) => Promise<boolean>;
  onView: (visitId: string) => void;
};

export function VisitCard({
  visit,
  isReadOnly = false,
  onReject,
  onCheckIn,
  onCheckOut,
  onView,
}: VisitCardProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const announced = isAnnounced(visit);
  const canReject =
    !isReadOnly &&
    (visit.status === "pending" || (visit.status === "approved" && !announced));
  const now = useNow(60_000, visit.status === "checked_in");
  const overstayed = isOverstayed(visit, now);

  async function run(action: (visitId: string) => Promise<boolean>) {
    setIsBusy(true);
    await action(visit.id);
    setIsBusy(false);
  }

  return (
    <article className="rounded-[24px] border border-[#e7e7ee] bg-white p-4 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="wrap-anywhere text-[15px] font-semibold tracking-[-0.02em] text-[#18181b]">
            {visit.visitorName}
          </h3>
          <p className="mt-1 wrap-anywhere text-sm text-[#666670]">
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
        {visit.vehiclePlate ? <span>Patente: {visit.vehiclePlate}</span> : null}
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

      <VisitNotes visit={visit} />

      {visit.status === "expired" ? (
        <p className="mt-3 text-sm font-medium text-[#4f4f59]">
          {visit.decidedBy
            ? "La persona no llegó y la autorización venció."
            : "Nadie de la residencia respondió a tiempo. Para insistir, cargá un ingreso nuevo."}
        </p>
      ) : null}

      {visit.status === "checked_in" && visit.entryTime ? (
        <div
          className={[
            "mt-3 rounded-2xl border px-3 py-2 text-sm",
            overstayed
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-100 bg-emerald-50/80 text-emerald-900",
          ].join(" ")}
        >
          <p className="font-medium">
            En el predio desde {formatMoment(visit.entryTime)}
          </p>
          <p className="mt-1">
            Tiempo en propiedad: {formatElapsed(visit.entryTime, now)}
          </p>
          {visit.entryBy ? (
            <p className="mt-1">Registró el ingreso: {visit.entryBy}</p>
          ) : null}
          {overstayed ? (
            <p className="mt-2 font-medium">
              {isReadOnly
                ? "Puede faltar registrar la salida: consultalo con la guardia."
                : "Confirmá si sigue adentro. Si ya se fue, registrá la salida."}
            </p>
          ) : null}
        </div>
      ) : null}

      {visit.status === "checked_out" && visit.entryTime && visit.exitTime ? (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
          <p>
            <span className="font-medium">Ingreso:</span>{" "}
            {formatMoment(visit.entryTime)}
            {visit.entryBy ? `, registró ${visit.entryBy}` : null}
          </p>
          <p className="mt-1">
            <span className="font-medium">Salida:</span>{" "}
            {formatMoment(visit.exitTime)}
            {visit.exitBy ? `, registró ${visit.exitBy}` : null}
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          aria-label={`Detalle de ${visit.visitorName}`}
          onClick={() => onView(visit.id)}
          className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-[#e4e4ea] bg-white px-3 py-2 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
        >
          <Eye className="h-4 w-4" />
          Detalle
        </button>

        {visit.status === "pending" ? (
          <span className="inline-flex min-h-11 items-center rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
            Esperando a la residencia.&nbsp;
            {visit.expiresAt ? (
              <ExpiryCountdown expiresAt={visit.expiresAt} />
            ) : null}
          </span>
        ) : null}

        {announced && !isReadOnly ? (
          isTooEarly(visit) ? (
            <span className="inline-flex min-h-11 items-center px-1 py-2 text-sm text-[#666670]">
              Todavía no es el día
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setIsComparing(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-sky-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-800"
            >
              <DoorOpen className="h-4 w-4" />
              Llegó: comparar datos
            </button>
          )
        ) : null}

        {visit.status === "approved" && !announced && !isReadOnly ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              // Con vehículo hace falta el carnet, si no se registró antes.
              visit.vehiclePlate && !visit.hasLicensePhoto
                ? setIsComparing(true)
                : run((id) => onCheckIn(id))
            }
            className="inline-flex min-h-11 disabled:opacity-60 items-center gap-2 rounded-2xl bg-sky-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-800"
          >
            <DoorOpen className="h-4 w-4" />
            Validar ingreso
          </button>
        ) : null}

        {canReject && !isRejecting ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setIsRejecting(true)}
            className="inline-flex min-h-11 disabled:opacity-60 items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
          >
            <XCircle className="h-4 w-4" />
            Rechazar
          </button>
        ) : null}

        {visit.status === "checked_in" && !isReadOnly ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => run(onCheckOut)}
            className="inline-flex min-h-11 disabled:opacity-60 items-center gap-2 rounded-2xl bg-emerald-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            <DoorClosed className="h-4 w-4" />
            Registrar salida
          </button>
        ) : null}
      </div>

      {canReject && isRejecting ? (
        <RejectForm
          onReject={async (note) => {
            await onReject(visit.id, note);
          }}
          onBack={() => setIsRejecting(false)}
        />
      ) : null}

      {isComparing ? (
        <VisitCompareDialog
          visit={visit}
          onConfirm={(vehicle) => onCheckIn(visit.id, vehicle)}
          onReject={async (note) => {
            await onReject(visit.id, note);
            setIsComparing(false);
          }}
          onClose={() => setIsComparing(false)}
        />
      ) : null}
    </article>
  );
}
