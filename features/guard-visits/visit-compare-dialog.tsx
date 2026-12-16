"use client";

import { useEffect, useRef, useState } from "react";
import { fetchLicensePhoto, type VehicleEntry } from "@/lib/api/visits";
import type { ScannedDocument } from "@/lib/documents/parse";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { describeHistory, formatSchedule } from "@/lib/visits";
import { useGuardVisits } from "./guard-visits-provider";
import { isValidPlate, VehicleFields, type VehicleDraft } from "./vehicle-fields";

type VisitCompareDialogProps = {
  visit: VisitItem;
  /** Lo leído del DNI, si se escaneó. */
  scanned?: ScannedDocument;
  onConfirm: (vehicle: VehicleEntry | null) => Promise<boolean>;
  onClose: () => void;
};

// Con puntos, como figura en el DNI: es más fácil de comparar a simple vista.
const formatDocument = (document: string) =>
  document.replace(/\B(?=(\d{3})+$)/g, ".");

/** La guardia compara lo que autorizó la casa con quien está en la puerta. */
export function VisitCompareDialog({
  visit,
  scanned,
  onConfirm,
  onClose,
}: VisitCompareDialogProps) {
  const { visits } = useGuardVisits();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasVehicle, setHasVehicle] = useState(Boolean(visit.vehiclePlate));
  const [vehicle, setVehicle] = useState<VehicleDraft>({
    plate: visit.vehiclePlate ?? "",
  });
  const scannedName = scanned
    ? `${scanned.firstName} ${scanned.lastName}`.trim()
    : "";
  const isReady =
    !hasVehicle || (isValidPlate(vehicle.plate) && vehicle.licensePhoto);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  // Si el carnet ya se registró al pedir la autorización, no hace falta otra foto.
  useEffect(() => {
    if (!visit.hasLicensePhoto) return;
    fetchLicensePhoto(visit.id)
      .then((licensePhoto) =>
        setVehicle((current) => ({ licensePhoto, ...current })),
      )
      .catch(console.error);
  }, [visit.id, visit.hasLicensePhoto]);

  async function handleConfirm() {
    setIsSaving(true);
    await onConfirm(
      hasVehicle && vehicle.licensePhoto
        ? { plate: vehicle.plate, licensePhoto: vehicle.licensePhoto }
        : null,
    );
    // Si falló, el motivo aparece arriba en la pantalla.
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="compare-title"
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[min(560px,calc(100vw-2rem))] overflow-y-auto rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
    >
      <h3
        id="compare-title"
        className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
      >
        Compará con el documento
      </h3>
      <p className="mt-1 text-sm leading-6 text-[#666670]">
        Va a {visit.destination}, {visit.residentName}. Autorizada por{" "}
        {visit.decidedBy ?? "la residencia"} para {formatSchedule(visit)}.{" "}
        {describeHistory(visits, visit.documentId)}
      </p>

      <dl className="mt-5 divide-y divide-[#efeff4] border-y border-[#efeff4]">
        <Fact label="Nombre" value={visit.visitorName} />
        {scannedName ? <Fact label="Dice el DNI" value={scannedName} /> : null}
        <Fact label="DNI" value={formatDocument(visit.documentId)} />
        {visit.companions?.map((companion, index) => (
          <Fact
            key={index}
            label={`Acompañante ${index + 1}`}
            value={`${companion.name}, DNI ${formatDocument(companion.document)}`}
          />
        ))}
      </dl>

      <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-base font-medium text-[#1f1f24]">
        <input
          type="checkbox"
          checked={hasVehicle}
          onChange={(event) => setHasVehicle(event.target.checked)}
          className="h-5 w-5 accent-[#6D28D9]"
        />
        Entra con vehículo
      </label>
      {hasVehicle ? (
        <VehicleFields
          people={[
            { name: visit.visitorName, document: visit.documentId },
            ...(visit.companions ?? []),
          ]}
          documentPhoto={scanned?.image}
          value={vehicle}
          onChange={setVehicle}
        />
      ) : null}

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={!isReady || isSaving}
          onClick={handleConfirm}
          className="min-h-12 rounded-2xl bg-sky-700 px-4 text-sm font-medium text-white transition hover:bg-sky-800 disabled:opacity-60"
        >
          {isSaving ? "Registrando..." : "Coincide, dejar ingresar"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
        >
          No coincide
        </button>
      </div>
      <p className="mt-4 text-sm leading-6 text-[#666670]">
        {isReady
          ? "Si algo no coincide, no ingresa. Cargá un ingreso nuevo con los datos reales y la residencia decide."
          : "Para entrar con vehículo hacen falta la patente y la foto del carnet."}
      </p>
    </dialog>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] items-baseline gap-3 py-3">
      <dt className="text-sm text-[#666670]">{label}</dt>
      <dd className="text-lg font-semibold tracking-[-0.01em] text-[#18181b]">
        {value}
      </dd>
    </div>
  );
}
