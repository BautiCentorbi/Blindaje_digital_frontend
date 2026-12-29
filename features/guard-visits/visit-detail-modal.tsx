"use client";

import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { fetchLicensePhoto } from "@/lib/api/visits";
import type { VisitItem } from "@/entities/visit/visit";
import { formatMoment, formatSchedule } from "@/lib/visits";
import { dialogClass, DialogHeader } from "@/shared/ui/dialog";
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
      className={dialogClass("md")}
    >
      <DialogHeader
        titleId="visit-detail-title"
        eyebrow="Detalle de visita"
        title={visit.visitorName}
        onClose={() => dialogRef.current?.close()}
      />
      <VisitStatusBadge status={visit.status} />

        <dl className="mt-4 grid gap-x-6 sm:grid-cols-2">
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
          className="min-h-11 text-sm font-semibold text-brand underline"
        >
          Ver el carnet de conducir
        </button>
      )}
      {error ? (
        <p role="alert" className="text-sm text-no">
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
    <div className="border-t border-line py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 wrap-anywhere text-base font-semibold text-ink">
        {value}
      </dd>
    </div>
  );
}
