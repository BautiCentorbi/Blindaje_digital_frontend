"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import { fetchLicensePhoto } from "@/lib/api/visits";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { formatMoment, formatSchedule } from "@/lib/visits";
import { PhotoPreview } from "./photo-preview";
import { decisionNoteLabel, noteLabel } from "./visit-notes";
import { VisitStatusBadge } from "./visit-status-badge";

type VisitDetailModalProps = {
  open: boolean;
  visit: VisitItem | null;
  onClose: () => void;
};

export function VisitDetailModal({
  open,
  visit,
  onClose,
}: VisitDetailModalProps) {
  if (!open || !visit) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#18181b]/40 p-4 backdrop-blur-sm">
      <div className="m-auto w-full max-w-2xl rounded-[28px] border border-[#e7e7ee] bg-white p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.32)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#6D28D9]">Detalle de visita</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
              {visit.visitorName}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#e4e4ea] bg-white text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <VisitStatusBadge status={visit.status} />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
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
          <DetailRow label="Patente" value={visit.vehiclePlate ?? "Sin registro"} />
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
        </div>

        {visit.hasLicensePhoto ? (
          <LicensePhoto key={visit.id} visitId={visit.id} />
        ) : null}
      </div>
    </div>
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
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8b8b97]">
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-medium text-[#1f1f24]">{value}</p>
    </div>
  );
}
