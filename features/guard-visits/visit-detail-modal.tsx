"use client";

import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { fetchLicensePhoto } from "@/lib/api/visits";
import type { VisitItem } from "@/entities/visit/visit";
import { formatMoment, formatSchedule } from "@/lib/visits";
import { CloseButton } from "@/shared/ui/close-button";
import { PhotoPreview } from "./photo-preview";
import { decisionNoteLabel, noteLabel } from "./visit-notes";
import { VisitStatusBadge } from "./visit-status-badge";

type VisitDetailModalProps = {
  visit: VisitItem;
  onClose: () => void;
};

export function VisitDetailModal({ visit, onClose }: VisitDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="visit-detail-title"
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[min(672px,calc(100vw-2rem))] overflow-y-auto rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
    >
        <div className="sticky -top-6 z-10 -mx-6 -mt-6 flex items-start justify-between gap-4 bg-white px-6 pb-2 pt-6">
          <div>
            <p className="text-sm font-medium text-[#6D28D9]">Detalle de visita</p>
            <h3
              id="visit-detail-title"
              className="mt-2 wrap-anywhere text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
              {visit.visitorName}
            </h3>
          </div>

          <CloseButton onClick={() => dialogRef.current?.close()} />
        </div>

        <div className="mt-4">
          <VisitStatusBadge status={visit.status} />
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <DetailRow label="Documento" value={visit.documentId} />
          <DetailRow label="Residente" value={visit.residentName} />
          <DetailRow label="Destino" value={visit.destination} />
          <DetailRow label="Horario" value={formatSchedule(visit)} />
          <DetailRow
            label="Ingreso"
            value={describeMovement(visit.entryTime, visit.entryBy)}
          />
          <DetailRow
            label="Salida"
            value={describeMovement(visit.exitTime, visit.exitBy)}
          />
          {visit.vehiclePlate ? (
            <DetailRow label="Patente" value={visit.vehiclePlate} />
          ) : null}
          <DetailRow
            label="Registrada por"
            value={visit.registeredByGuard ?? "El residente"}
          />
          <DetailRow
            label={visit.status === "rejected" ? "Rechazada por" : "Autorizada por"}
            value={visit.decidedBy ?? "Nadie"}
          />
          <DetailRow
            label="Acompañantes"
            value={
              visit.companions?.length
                ? visit.companions
                    .map(({ name, document }) => `${name} (DNI ${document})`)
                    .join(", ")
                : "Sin acompañantes"
            }
          />
          {visit.note ? (
            <DetailRow label={noteLabel(visit)} value={visit.note} />
          ) : null}
          {visit.decisionNote ? (
            <DetailRow
              label={decisionNoteLabel(visit)}
              value={visit.decisionNote}
            />
          ) : null}
        </dl>

        {visit.hasLicensePhoto ? (
          <LicensePhoto visitId={visit.id} />
        ) : null}
    </dialog>
  );
}

function LicensePhoto({ visitId }: { visitId: string }) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      setPhoto(await fetchLicensePhoto(visitId));
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }

  return (
    <div className="mt-4">
      {photo ? (
        <PhotoPreview photo={photo} label="Carnet de conducir" />
      ) : (
        <button
          type="button"
          onClick={load}
          className="min-h-11 text-sm font-medium text-[#6D28D9] underline"
        >
          Ver el carnet de conducir
        </button>
      )}
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function describeMovement(time?: string, by?: string) {
  if (!time) return "Sin registro";
  return by ? `${formatMoment(time)}, registró ${by}` : formatMoment(time);
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#efeff4] bg-[#fafafe] p-4">
      <dt className="text-sm text-[#666670]">{label}</dt>
      <dd className="mt-1 wrap-anywhere text-base font-medium text-[#1f1f24]">
        {value}
      </dd>
    </div>
  );
}
