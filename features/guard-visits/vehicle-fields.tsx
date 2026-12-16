"use client";

import { useState } from "react";
import { fileToCanvas, findLicenseOwner, toPhoto } from "@/lib/documents/read";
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
  value: VehicleDraft;
  onChange: (value: VehicleDraft) => void;
};

export const isValidPlate = (plate: string) =>
  /^[A-Z0-9]{5,10}$/.test(plate.toUpperCase().replace(/[\s.-]/g, ""));

/** Patente y carnet de quien maneja, al lado del DNI para compararlos. */
export function VehicleFields({
  people,
  documentPhoto,
  value,
  onChange,
}: VehicleFieldsProps) {
  const [ownDocumentPhoto, setOwnDocumentPhoto] = useState(documentPhoto);
  const [check, setCheck] = useState<Check | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleLicense(file: File) {
    setError(null);
    try {
      const canvas = await fileToCanvas(file);
      onChange({ ...value, licensePhoto: toPhoto(canvas) });
      setCheck({ state: "reading" });
      // El número de carnet es el DNI.
      const owner = await findLicenseOwner(
        canvas,
        people.map(({ document }) => document).filter(Boolean),
      );
      const person = people.find(({ document }) => document === owner);
      setCheck(person ? { state: "match", person } : { state: "unknown" });
    } catch (cause) {
      console.error(cause);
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
      <label className="block space-y-2 text-sm font-medium text-[#2f2f37]">
        <span>Patente</span>
        <input
          type="text"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={12}
          value={value.plate}
          onChange={(event) =>
            onChange({ ...value, plate: event.target.value.toUpperCase() })
          }
          className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base font-normal text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
        />
      </label>

      <div className="grid grid-cols-2 items-end gap-3">
        <PhotoSlot
          label="DNI"
          photo={ownDocumentPhoto}
          onSelect={handleDocument}
        />
        <PhotoSlot
          label="Carnet de conducir"
          photo={value.licensePhoto}
          onSelect={handleLicense}
        />
      </div>

      <div aria-live="polite" className="text-sm leading-6">
        {error ? <p className="font-medium text-red-700">{error}</p> : null}
        {check?.state === "reading" ? (
          <p className="text-[#666670]">Buscando el DNI en el carnet...</p>
        ) : null}
        {check?.state === "match" ? (
          <p className="font-medium text-emerald-800">
            El carnet tiene el DNI de {check.person.name || "la visita"}. Compará las fotos con
            la persona y fijate que no esté vencido.
          </p>
        ) : null}
        {check?.state === "unknown" ? (
          <p className="font-medium text-amber-800">
            No se pudo leer el DNI en el carnet. Ampliá la foto y compará el
            número y la cara. Si coinciden, podés seguir.
          </p>
        ) : null}
      </div>

      <p className="text-sm leading-6 text-[#666670]">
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
      <p className="text-sm font-medium text-[#2f2f37]">{label}</p>
      {photo ? (
        <PhotoPreview key={photo} photo={photo} label={label} />
      ) : null}
      <label className="mt-2 flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border border-[#d4d4de] bg-white px-4 text-sm font-medium text-[#4f4f59] transition focus-within:ring-4 focus-within:ring-violet-500/20 hover:border-violet-200 hover:text-[#6D28D9]">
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
