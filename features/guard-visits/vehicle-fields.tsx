"use client";

import { useRef, useState } from "react";
import { JPEG_PREFIX } from "@/lib/api/visits";
import { fileToCanvas, findLicenseOwner, toPhoto } from "@/lib/documents/read";
import { normalizePlate } from "@/lib/visits";
import { useStationLicense } from "@/shared/hooks/use-station-license";
import { buttonClass } from "@/shared/ui/button-class";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { PhotoPreview } from "./photo-preview";

export type VehicleDraft = {
  plate: string;
  /** Foto del carnet, como data URL. */
  licensePhoto?: string;
};

type Person = { name: string; document: string };

type Check =
  | { state: "reading" }
  | { state: "match"; person: Person }
  | { state: "unknown" };

type VehicleFieldsProps = {
  /** Quienes ingresan: cualquiera puede ser quien maneja. */
  people: Person[];
  /** Foto del DNI tomada al leerlo. Nunca sale de este dispositivo. */
  documentPhoto?: string;
  /** Si la persona está en el puesto de la entrada, la foto del carnet la saca el puesto. */
  stationId?: number;
  /** La patente que anunció o autorizó la casa: si se escribe otra, se avisa sin impedir nada. */
  expectedPlate?: string;
  /** El carnet ya se registró al pedir la autorización y se está cargando. */
  hasStoredLicense?: boolean;
  value: VehicleDraft;
  /** Recibe el cambio y no el valor final: la foto puede llegar mientras se escribe la patente. */
  onChange: (update: (current: VehicleDraft) => VehicleDraft) => void;
};

export const isValidPlate = (plate: string) =>
  /^[A-Z0-9]{5,10}$/.test(normalizePlate(plate));

/** Patente y carnet de quien maneja, al lado del DNI para compararlos. */
export function VehicleFields({
  people,
  documentPhoto,
  stationId,
  expectedPlate,
  hasStoredLicense = false,
  value,
  onChange,
}: VehicleFieldsProps) {
  const [ownDocumentPhoto, setOwnDocumentPhoto] = useState<string>();
  const [check, setCheck] = useState<Check | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Leer el carnet tarda: si ya hay otra foto, el resultado de la anterior no vale. */
  const lastPhoto = useRef(0);
  const isOtherPlate =
    expectedPlate !== undefined &&
    isValidPlate(value.plate) &&
    normalizePlate(value.plate) !== normalizePlate(expectedPlate);

  const station = useStationLicense(
    stationId,
    !hasStoredLicense && !value.licensePhoto,
    async (photo) =>
      handleLicense(await (await fetch(JPEG_PREFIX + photo)).blob()),
  );

  async function handleLicense(file: Blob) {
    const photo = ++lastPhoto.current;
    const isCurrent = () => photo === lastPhoto.current;
    setError(null);
    try {
      const canvas = await fileToCanvas(file);
      if (!isCurrent()) return;
      const licensePhoto = toPhoto(canvas);
      onChange((current) => ({ ...current, licensePhoto }));
      setCheck({ state: "reading" });
      // El número de carnet es el DNI.
      const owner = await findLicenseOwner(
        canvas,
        people.map(({ document }) => document).filter(Boolean),
      );
      if (!isCurrent()) return;
      const person = people.find(({ document }) => document === owner);
      setCheck(person ? { state: "match", person } : { state: "unknown" });
    } catch (cause) {
      console.error(cause);
      if (!isCurrent()) return;
      setCheck({ state: "unknown" });
      setError("No se pudo procesar la foto. Probá sacarla de nuevo.");
    }
  }

  async function handleDocument(file: File) {
    setError(null);
    try {
      setOwnDocumentPhoto(toPhoto(await fileToCanvas(file)));
    } catch {
      setError("Ese archivo no se puede abrir como imagen.");
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div>
        <label className={`${labelClass} space-y-2`}>
          <span>Patente</span>
          <input
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={12}
            value={value.plate}
            onChange={(event) => {
              const plate = event.target.value.toUpperCase();
              onChange((current) => ({ ...current, plate }));
            }}
            className={fieldClass}
          />
        </label>
        <div aria-live="polite">
          {isOtherPlate ? (
            <p className="mt-3 wrap-anywhere rounded-control bg-wait-soft px-3 py-2 text-sm font-semibold text-wait">
              La patente no coincide: la casa autorizó {expectedPlate}.
            </p>
          ) : null}
        </div>
      </div>

      {stationId === undefined ? null : (
        <div className="rounded-control bg-subtle p-4">
          <p role="status" className="text-sm leading-6 text-ink">
            {station.isWaiting
              ? "El puesto le está pidiendo el carnet. La foto aparece acá sola."
              : "Si la foto no se ve bien, pedile al puesto que saque otra."}
          </p>
          {station.error ? (
            <p role="alert" className="mt-1 text-sm font-medium text-no">
              {station.error}
            </p>
          ) : null}
          <button
            type="button"
            disabled={station.isWaiting}
            onClick={station.ask}
            className={buttonClass("secondary", "mt-3 w-full")}
          >
            {station.isWaiting ? "Esperando la foto..." : "Pedir el carnet en el puesto"}
          </button>
        </div>
      )}

      <div
        className={`grid items-end gap-3 ${stationId === undefined ? "grid-cols-2" : ""}`}
      >
        {/* Desde la garita no se puede fotografiar, y la del DNI no sale del puesto. */}
        {stationId === undefined ? (
          <PhotoSlot
            label="DNI"
            photo={ownDocumentPhoto ?? documentPhoto}
            onSelect={handleDocument}
          />
        ) : null}
        <PhotoSlot
          label="Carnet de conducir"
          photo={value.licensePhoto}
          onSelect={handleLicense}
        />
      </div>

      <div aria-live="polite" className="text-sm leading-6">
        {error ? <p className="font-medium text-no">{error}</p> : null}
        {check?.state === "reading" ? (
          <p className="text-muted">Buscando el DNI en el carnet...</p>
        ) : null}
        {check?.state === "match" ? (
          <p className="rounded-control bg-ok-soft px-3 py-2 font-semibold text-ok-strong">
            El carnet tiene el DNI de {check.person.name || "la visita"}. Compará las fotos con
            la persona y fijate que no esté vencido.
          </p>
        ) : null}
        {check?.state === "unknown" ? (
          <p className="rounded-control bg-wait-soft px-3 py-2 font-semibold text-wait">
            No se pudo leer el DNI en el carnet. Ampliá la foto y compará el
            número y la cara. Si coinciden, podés seguir.
          </p>
        ) : null}
      </div>

      <p className="text-sm leading-6 text-muted">
        La foto del carnet se borra con la salida, o si la visita no ingresa. La
        del DNI no se guarda.
      </p>
    </div>
  );
}

function PhotoSlot({
  label,
  photo,
  onSelect,
}: {
  label: string;
  photo?: string;
  onSelect: (file: File) => void;
}) {
  return (
    <div>
      <p className="text-sm font-semibold text-body">{label}</p>
      {photo ? (
        <PhotoPreview key={photo} photo={photo} label={label} />
      ) : null}
      <label className="mt-2 flex min-h-12 cursor-pointer items-center justify-center rounded-control border border-edge bg-surface px-4 text-sm font-semibold text-body transition focus-within:ring-4 focus-within:ring-brand/20 hover:border-brand hover:text-brand">
        {photo ? "Sacar de nuevo" : "Sacar foto"}
        {/* Abre la cámara propia del teléfono, que enfoca mejor. */}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={`Foto: ${label}`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onSelect(file);
          }}
          className="sr-only"
        />
      </label>
    </div>
  );
}
