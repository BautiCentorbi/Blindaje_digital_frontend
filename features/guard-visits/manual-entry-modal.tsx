"use client";

import { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  fetchResidents,
  type ManualVisitInput,
  type ResidentOption,
} from "@/lib/api/visits";
import { formatUnit } from "@/lib/units";
import type { ScannedDocument } from "@/lib/documents/parse";
import { X, ScanText } from "lucide-react";
import { isValidPlate, VehicleFields, type VehicleDraft } from "./vehicle-fields";
import { DocumentScanner } from "./document-scanner";
import { findNoteProblem, isValidDocument, onlyDigits } from "@/lib/visits";
import { CompanionsForm } from "@/shared/ui/companions-form";
import { NoteField } from "@/shared/ui/note-field";

type ManualEntryModalProps = {
  /** Lo que ya se leyó del DNI. */
  initial?: ScannedDocument;
  /** Si esa persona ya vino antes. */
  history?: string;
  onClose: () => void;
  onSubmit: (input: ManualVisitInput) => Promise<boolean>;
};

function residentLabel({ fullName, unit }: ResidentOption) {
  return unit ? `${formatUnit(unit)} · ${fullName}` : fullName;
}

const emptyCompanions = [
  { fullName: "", documentId: "" },
  { fullName: "", documentId: "" },
  { fullName: "", documentId: "" },
  { fullName: "", documentId: "" },
];

export function ManualEntryModal({
  initial,
  history,
  onClose,
  onSubmit,
}: ManualEntryModalProps) {
  const [entryType, setEntryType] = useState<"pedestrian" | "vehicle">(
    "pedestrian",
  );
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [residentsError, setResidentsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [firstName, setFirstName] = useState(initial?.firstName ?? "");
  const [lastName, setLastName] = useState(initial?.lastName ?? "");
  const [documentId, setDocumentId] = useState(initial?.documentId ?? "");
  const [residentId, setResidentId] = useState("");
  const [companionsCount, setCompanionsCount] = useState(0);
  const [companions, setCompanions] = useState(emptyCompanions);
  const [vehicle, setVehicle] = useState<VehicleDraft>({ plate: "" });
  const [note, setNote] = useState("");
  /** De quién es el DNI que se está leyendo: la visita o un acompañante, por posición. */
  const [scanTarget, setScanTarget] = useState<number | "visitor" | null>(null);

  useEffect(() => {
    fetchResidents()
      .then(setResidents)
      .catch((cause) => setResidentsError(getErrorMessage(cause)));
  }, []);

  const selectedResident = useMemo(
    () =>
      residents.find((resident) => String(resident.id) === residentId) ?? null,
    [residentId, residents],
  );
  const isVehicleEntry = entryType === "vehicle";
  const activeCompanions = companions.slice(0, companionsCount);
  const hasValidCompanions = activeCompanions.every(
    (companion) =>
      companion.fullName.trim() && isValidDocument(companion.documentId),
  );
  const canSubmit =
    hasValidCompanions &&
    findNoteProblem(note) === null &&
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    isValidDocument(documentId) &&
    residentId.trim().length > 0 &&
    (!isVehicleEntry ||
      (isValidPlate(vehicle.plate) && Boolean(vehicle.licensePhoto)));

  function handleClose() {
    onClose();
  }

  function handleScan(data: ScannedDocument) {
    if (scanTarget === "visitor") {
      setFirstName(data.firstName);
      setLastName(data.lastName);
      setDocumentId(data.documentId);
    } else if (scanTarget !== null) {
      const fullName = `${data.firstName} ${data.lastName}`.trim();
      handleChangeCompanion(scanTarget, "fullName", fullName);
      handleChangeCompanion(scanTarget, "documentId", data.documentId);
    }
    setScanTarget(null);
  }

  function handleChangeCompanion(
    index: number,
    field: "fullName" | "documentId",
    value: string,
  ) {
    setCompanions((current) =>
      current.map((companion, companionIndex) =>
        companionIndex === index
          ? { ...companion, [field]: value }
          : companion,
      ),
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    const saved = await onSubmit({
      visitorName: `${firstName.trim()} ${lastName.trim()}`,
      visitorDocument: onlyDigits(documentId),
      residentId: Number(residentId),
      vehicle:
        isVehicleEntry && vehicle.licensePhoto
          ? { plate: vehicle.plate, licensePhoto: vehicle.licensePhoto }
          : null,
      companions: activeCompanions.map(({ fullName, documentId: document }) => ({
        name: fullName,
        document: onlyDigits(document),
      })),
      note,
    });
    setIsSubmitting(false);

    // Si falla queda abierto, para no perder lo cargado.
    if (saved) onClose();
  }

  return (
    <>
      <div className="fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-[#18181b]/40 p-4 backdrop-blur-sm">
        <div className="m-auto w-full max-w-4xl rounded-[28px] border border-[#e7e7ee] bg-white p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.32)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#6D28D9]">Nuevo ingreso</p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
                Pedir autorización
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#666670]">
                Elegí a quién visita. La casa recibe el pedido y responde.{" "}
                {history}
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#e4e4ea] bg-white text-[#4f4f59]"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.9fr]"
            onSubmit={handleSubmit}
          >
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setEntryType("pedestrian")}
                  className={[
                    "rounded-2xl border px-4 py-4 text-left transition",
                    entryType === "pedestrian"
                      ? "border-violet-200 bg-violet-50"
                      : "border-[#e4e4ea] bg-white",
                  ].join(" ")}
                >
                  <p className="text-sm font-medium text-[#1f1f24]">Peatonal</p>
                  <p className="mt-1 text-sm text-[#666670]">Ingreso sin vehículo</p>
                </button>

                <button
                  type="button"
                  onClick={() => setEntryType("vehicle")}
                  className={[
                    "rounded-2xl border px-4 py-4 text-left transition",
                    entryType === "vehicle"
                      ? "border-violet-200 bg-violet-50"
                      : "border-[#e4e4ea] bg-white",
                  ].join(" ")}
                >
                  <p className="text-sm font-medium text-[#1f1f24]">Vehicular</p>
                  <p className="mt-1 text-sm text-[#666670]">Con patente y carnet</p>
                </button>
              </div>

              <div className="rounded-[24px] border border-[#efeff4] bg-[#fafafe] p-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setScanTarget("visitor")}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#6D28D9] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700"
                  >
                    <ScanText className="h-4 w-4" />
                    Leer DNI
                  </button>

                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  label="Nombre"
                  value={firstName}
                  onChange={setFirstName}
                  required
                />
                <InputField
                  label="Apellido"
                  value={lastName}
                  onChange={setLastName}
                  required
                />
                <InputField
                  label="DNI"
                  value={documentId}
                  onChange={setDocumentId}
                  required
                />

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#2f2f37]">
                    A quién visita
                  </label>
                  <select
                    required
                    value={residentId}
                    onChange={(e) => setResidentId(e.target.value)}
                    className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-sm text-[#1f1f24] outline-none"
                  >
                    <option value="">Seleccionar residente</option>
                    {residents.map((resident) => (
                      <option key={resident.id} value={resident.id}>
                        {residentLabel(resident)}
                      </option>
                    ))}
                  </select>
                  {residentsError ? (
                    <p role="alert" className="text-sm text-red-700">
                      No se pudieron cargar los residentes. {residentsError}
                    </p>
                  ) : null}
                </div>
              </div>

              {isVehicleEntry ? (
                <VehicleFields
                  people={[
                    {
                      name: `${firstName} ${lastName}`.trim(),
                      document: onlyDigits(documentId),
                    },
                    ...activeCompanions.map((companion) => ({
                      name: companion.fullName,
                      document: onlyDigits(companion.documentId),
                    })),
                  ]}
                  documentPhoto={initial?.image}
                  value={vehicle}
                  onChange={setVehicle}
                />
              ) : null}

              <CompanionsForm
                count={companionsCount}
                companions={companions}
                onChangeCount={setCompanionsCount}
                onChangeCompanion={handleChangeCompanion}
                onScan={setScanTarget}
              />

              <NoteField
                label="Nota para la casa (opcional)"
                placeholder="Por ejemplo: trae un paquete"
                value={note}
                onChange={setNote}
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-[24px] border border-[#efeff4] bg-[#fafafe] p-5">
                <p className="text-sm font-medium text-[#6D28D9]">Resumen</p>
                <div className="mt-4 space-y-3 text-sm text-[#4f4f59]">
                  <p>
                    <span className="font-medium">Tipo:</span>{" "}
                    {isVehicleEntry ? "Vehicular" : "Peatonal"}
                  </p>
                  <p>
                    <span className="font-medium">Principal:</span>{" "}
                    {[firstName, lastName].filter(Boolean).join(" ") || "Sin datos"}
                  </p>
                  <p>
                    <span className="font-medium">DNI:</span>{" "}
                    {documentId || "Sin dato"}
                  </p>
                  <p>
                    <span className="font-medium">Residente:</span>{" "}
                    {selectedResident
                      ? residentLabel(selectedResident)
                      : "Sin seleccionar"}
                  </p>
                  {isVehicleEntry ? (
                    <>
                      <p>
                        <span className="font-medium">Patente:</span>{" "}
                        {vehicle.plate || "Sin dato"}
                      </p>
                    </>
                  ) : null}
                  <p>
                    <span className="font-medium">Acompañantes:</span>{" "}
                    {companionsCount}
                  </p>
                </div>
              </div>

              {!canSubmit ? (
                <p className="text-sm text-[#666670]">
                  Completá nombre, apellido, DNI (7 u 8 dígitos) y residente para
                  registrar la visita.
                  {hasValidCompanions
                    ? ""
                    : " Falta el nombre o el DNI de algún acompañante."}
                  {isVehicleEntry
                    ? " Con vehículo también hacen falta la patente y la foto del carnet."
                    : ""}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className="w-full rounded-2xl bg-[#6D28D9] px-4 py-3 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Registrando..." : "Registrar y pedir autorización"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {scanTarget !== null ? (
        <DocumentScanner
          onRead={handleScan}
          onClose={() => setScanTarget(null)}
        />
      ) : null}

    </>
  );
}

function InputField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-[#2f2f37]">{label}</label>
      <input
        type="text"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-sm text-[#1f1f24] outline-none"
      />
    </div>
  );
}
