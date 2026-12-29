"use client";

import { useState } from "react";
import { Clock, DoorOpen, Eye, XCircle } from "lucide-react";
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
import { buttonClass } from "@/shared/ui/button-class";
import { ExpiryCountdown } from "@/shared/ui/expiry-countdown";
import { ExitButton } from "./exit-button";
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
    <article className="rounded-card bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="wrap-anywhere text-xl font-semibold tracking-[-0.02em] text-ink">
            {visit.visitorName}
          </h3>
          <p className="mt-0.5 wrap-anywhere text-base text-body">
            {visit.residentName} · {visit.destination}
          </p>
        </div>

        <VisitStatusBadge status={visit.status} />
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>DNI: {visit.documentId}</span>
        <span>
          {announced ? "Llega" : "Fecha"}: {formatSchedule(visit)}
        </span>
        {visit.vehiclePlate ? <span>Patente: {visit.vehiclePlate}</span> : null}
      </div>

      {visit.decidedBy ? (
        <p className="mt-1 text-sm text-muted">
          {visit.status === "rejected"
            ? "Rechazó"
            : announced
              ? "Anunció"
              : "Autorizó"}
          :{" "}
          {visit.decidedBy}
        </p>
      ) : null}

      {visit.status === "pending" ? (
        <p className="mt-3 flex items-start gap-2 rounded-control bg-wait-soft px-3 py-2 text-base font-semibold text-wait">
          <Clock aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <span className="min-w-0 flex-1">
            Esperando a la residencia.{" "}
            {visit.expiresAt ? (
              <ExpiryCountdown expiresAt={visit.expiresAt} />
            ) : null}
          </span>
        </p>
      ) : null}

      <VisitNotes visit={visit} />

      {visit.status === "expired" ? (
        <p className="mt-3 text-sm font-medium text-body">
          {visit.decidedBy
            ? "La persona no llegó y la autorización venció."
            : "Nadie de la residencia respondió a tiempo. Para insistir, cargá un ingreso nuevo."}
        </p>
      ) : null}

      {visit.status === "checked_in" && visit.entryTime ? (
        <div
          className={[
            "mt-3 rounded-control px-3 py-2 text-sm",
            overstayed ? "bg-wait-soft text-wait" : "bg-info-soft text-info",
          ].join(" ")}
        >
          <p className="text-base font-semibold">
            En el predio desde {formatMoment(visit.entryTime)}
          </p>
          <p className="mt-0.5">
            Tiempo en propiedad: {formatElapsed(visit.entryTime, now)}
          </p>
          {visit.entryBy ? (
            <p className="mt-0.5">Registró el ingreso: {visit.entryBy}</p>
          ) : null}
          {overstayed ? (
            <p className="mt-2 font-semibold">
              {isReadOnly
                ? "Puede faltar registrar la salida: consultalo con la guardia."
                : "Confirmá si sigue adentro. Si ya se fue, registrá la salida."}
            </p>
          ) : null}
        </div>
      ) : null}

      {visit.status === "checked_out" && visit.entryTime && visit.exitTime ? (
        <div className="mt-3 rounded-control bg-subtle px-3 py-2 text-sm text-body">
          <p>
            <span className="font-semibold">Ingreso:</span>{" "}
            {formatMoment(visit.entryTime)}
            {visit.entryBy ? `, registró ${visit.entryBy}` : null}
          </p>
          <p className="mt-1">
            <span className="font-semibold">Salida:</span>{" "}
            {formatMoment(visit.exitTime)}
            {visit.exitBy ? `, registró ${visit.exitBy}` : null}
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {announced && !isReadOnly ? (
          isTooEarly(visit) ? (
            <span className="inline-flex min-h-11 w-full items-center text-sm text-muted sm:w-auto">
              Todavía no es el día
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setIsComparing(true)}
              className={buttonClass("success", "w-full sm:w-auto")}
            >
              <DoorOpen aria-hidden className="h-5 w-5" />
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
            className={buttonClass("success", "w-full sm:w-auto")}
          >
            <DoorOpen aria-hidden className="h-5 w-5" />
            Validar ingreso
          </button>
        ) : null}

        {visit.status === "checked_in" && !isReadOnly ? (
          <ExitButton
            visitorName={visit.visitorName}
            onConfirm={() => onCheckOut(visit.id)}
            className="min-h-12 w-full sm:w-auto"
          />
        ) : null}

        <button
          type="button"
          aria-label={`Detalle de ${visit.visitorName}`}
          onClick={() => onView(visit.id)}
          className={buttonClass("secondary", "flex-1 px-4 sm:flex-none")}
        >
          <Eye aria-hidden className="h-4 w-4" />
          Detalle
        </button>

        {canReject && !isRejecting ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setIsRejecting(true)}
            className={buttonClass("danger", "flex-1 px-4 sm:flex-none")}
          >
            <XCircle aria-hidden className="h-4 w-4" />
            Rechazar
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
