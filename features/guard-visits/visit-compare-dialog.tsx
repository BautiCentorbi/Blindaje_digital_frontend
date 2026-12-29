"use client";

import { useEffect, useRef, useState } from "react";
import {
  fetchLicensePhoto,
  fetchVisitorHistory,
  type VehicleEntry,
} from "@/lib/api/visits";
import type { ScannedDocument } from "@/lib/documents/parse";
import type { VisitItem } from "@/entities/visit/visit";
import { describeHistory, formatSchedule } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { dialogClass, DialogFooter, DialogHeader } from "@/shared/ui/dialog";
import { RejectForm } from "./reject-form";
import { VisitNotes } from "./visit-notes";
import { isValidPlate, VehicleFields, type VehicleDraft } from "./vehicle-fields";

type VisitCompareDialogProps = {
  visit: VisitItem;
  /** Lo leído del DNI, si se escaneó. */
  scanned?: ScannedDocument;
  /** Puesto de la entrada donde está la persona, si se leyó ahí. */
  stationId?: number;
  onConfirm: (vehicle: VehicleEntry | null) => Promise<boolean>;
  /** Si algo no coincide, la visita queda rechazada aunque la casa la haya autorizado. */
  onReject: (note: string) => Promise<void>;
  onClose: () => void;
};

// Con puntos, como figura en el DNI: es más fácil de comparar a simple vista.
export const formatDocument = (document: string) =>
  document.replace(/\B(?=(\d{3})+$)/g, ".");

/** La guardia compara lo que autorizó la casa con quien está en la puerta. */
export function VisitCompareDialog({
  visit,
  scanned,
  stationId,
  onConfirm,
  onReject,
  onClose,
}: VisitCompareDialogProps) {
  const [history, setHistory] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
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

  useEffect(() => {
    fetchVisitorHistory(visit.documentId)
      .then((found) => setHistory(describeHistory(found)))
      .catch(console.error);
  }, [visit.documentId]);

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
      className={dialogClass("md")}
    >
      <DialogHeader
        titleId="compare-title"
        title="Compará con el documento"
        onClose={onClose}
      />

      {/* Lo que hay que mirar contra el documento, antes que todo y bien grande. */}
      <dl className="mt-1 divide-y divide-line rounded-control border-2 border-ink px-4">
        <Fact label="Nombre" value={visit.visitorName} />
        {scannedName ? <Fact label="Dice el DNI" value={scannedName} /> : null}
        <Fact label="DNI" value={formatDocument(visit.documentId)} isNumber />
        {visit.companions?.map((companion, index) => (
          <Fact
            key={index}
            label={`Acompañante ${index + 1}`}
            value={`${companion.name}, DNI\u00a0${formatDocument(companion.document)}`}
          />
        ))}
      </dl>

      <p className="mt-3 wrap-anywhere text-sm leading-6 text-muted">
        Va a {visit.destination}, {visit.residentName}. Autorizada por{" "}
        {visit.decidedBy ?? "la residencia"} para {formatSchedule(visit)}.{" "}
        {history}
      </p>

      <VisitNotes visit={visit} />

      {isRejecting ? (
        <RejectForm onReject={onReject} onBack={() => setIsRejecting(false)} />
      ) : (
        <>
          <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-base font-semibold text-ink">
            <input
              type="checkbox"
              checked={hasVehicle}
              onChange={(event) => setHasVehicle(event.target.checked)}
              className="h-5 w-5 accent-brand"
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
              stationId={stationId}
              expectedPlate={visit.vehiclePlate}
              hasStoredLicense={visit.hasLicensePhoto}
              value={vehicle}
              onChange={setVehicle}
            />
          ) : null}

          <p className="mt-4 text-sm leading-6 text-muted">
            {isReady
              ? "Para salir sin decidir, usá la cruz."
              : "Para entrar con vehículo hacen falta la patente y la foto del carnet."}
          </p>
          <DialogFooter>
            <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr]">
              <button
                type="button"
                disabled={!isReady || isSaving}
                onClick={handleConfirm}
                className={buttonClass("success", "", "lg")}
              >
                {isSaving ? "Registrando..." : "Coincide, dejar ingresar"}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsRejecting(true)}
                className={buttonClass("danger")}
              >
                No coincide, rechazar
              </button>
            </div>
          </DialogFooter>
        </>
      )}
    </dialog>
  );
}

function Fact({
  label,
  value,
  isNumber = false,
}: {
  label: string;
  value: string;
  isNumber?: boolean;
}) {
  return (
    <div className="py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={`wrap-anywhere font-semibold text-ink ${isNumber ? "text-3xl tabular-nums tracking-wide" : "text-2xl tracking-[-0.01em]"}`}
      >
        {value}
      </dd>
    </div>
  );
}
