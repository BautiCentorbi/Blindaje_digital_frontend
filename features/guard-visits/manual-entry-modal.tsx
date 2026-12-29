"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  fetchResidents,
  type ManualVisitInput,
  type ResidentOption,
} from "@/lib/api/visits";
import { formatUnit } from "@/lib/units";
import type { ScannedDocument } from "@/lib/documents/parse";
import type { VisitItem } from "@/entities/visit/visit";
import { ScanText } from "lucide-react";
import { isValidPlate, VehicleFields, type VehicleDraft } from "./vehicle-fields";
import { useGuardVisits } from "./guard-visits-provider";
import { DocumentScanner } from "./document-scanner";
import { findNoteProblem, isValidDocument, onlyDigits } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { dialogClass, DialogFooter, DialogHeader } from "@/shared/ui/dialog";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { CompanionsForm } from "@/shared/ui/companions-form";
import { NoteField } from "@/shared/ui/note-field";

type ManualEntryModalProps = {
  /** Lo que ya se leyó del DNI. */
  initial?: ScannedDocument;
  /** Visita anunciada parecida: se copian la casa, los acompañantes y la patente. */
  announced?: VisitItem;
  /** Puesto de la entrada donde está la persona, si se leyó ahí. */
  stationId?: number;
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
  announced,
  stationId,
  history,
  onClose,
  onSubmit,
}: ManualEntryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  /** La anunciada cuyos datos siguen cargados; se olvida si se lee el DNI de otra persona. */
  const [copied, setCopied] = useState(announced);
  /** La guardia tocó "Peatonal" o "Vehicular". */
  const [hasChosenType, setHasChosenType] = useState(false);
  const { error } = useGuardVisits();
  const [hasFailed, setHasFailed] = useState(false);
  const [entryType, setEntryType] = useState<"pedestrian" | "vehicle">(
    announced?.vehiclePlate ? "vehicle" : "pedestrian",
  );
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [residentsError, setResidentsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [firstName, setFirstName] = useState(initial?.firstName ?? "");
  const [lastName, setLastName] = useState(initial?.lastName ?? "");
  const [documentId, setDocumentId] = useState(initial?.documentId ?? "");
  /** Último DNI leído de la visita, con su foto. */
  const [scanned, setScanned] = useState(initial);
  /** Si leyeron otro DNI, esa persona está en la garita y no en el puesto. */
  const isSamePerson = scanned?.documentId === initial?.documentId;
  const [residentId, setResidentId] = useState(
    String(announced?.residentId ?? ""),
  );
  const [companionsCount, setCompanionsCount] = useState(
    Math.min(announced?.companions?.length ?? 0, emptyCompanions.length),
  );
  const [companions, setCompanions] = useState(() =>
    emptyCompanions.map((empty, index) => {
      const companion = announced?.companions?.[index];
      return companion
        ? { fullName: companion.name, documentId: companion.document }
        : empty;
    }),
  );
  const [vehicle, setVehicle] = useState<VehicleDraft>({
    plate: announced?.vehiclePlate ?? "",
  });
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

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function handleScan(data: ScannedDocument) {
    if (scanTarget === "visitor") {
      setFirstName(data.firstName);
      setLastName(data.lastName);
      setDocumentId(data.documentId);
      setScanned(data);
      // El carnet que ya estaba era de la persona anterior.
      if (data.documentId !== scanned?.documentId) {
        setVehicle(({ plate }) => ({ plate }));
        if (copied) dropCopied(copied);
      }
    } else if (scanTarget !== null) {
      const fullName = `${data.firstName} ${data.lastName}`.trim();
      handleChangeCompanion(scanTarget, "fullName", fullName);
      handleChangeCompanion(scanTarget, "documentId", data.documentId);
    }
    setScanTarget(null);
  }

  /** Lo copiado de la anunciada no es de otra persona; lo que se cambió a mano queda. */
  function dropCopied(visit: VisitItem) {
    if (residentId === String(visit.residentId ?? "")) setResidentId("");
    if (vehicle.plate === visit.vehiclePlate) {
      setVehicle({ plate: "" });
      if (!hasChosenType) setEntryType("pedestrian");
    }
    const isCopied = (
      { fullName, documentId: document }: (typeof companions)[number],
      index: number,
    ) =>
      fullName === visit.companions?.[index]?.name &&
      document === visit.companions[index].document;
    const own = companions.filter((entry, index) => !isCopied(entry, index));
    setCompanions(emptyCompanions.map((empty, index) => own[index] ?? empty));
    setCompanionsCount(
      activeCompanions.filter((entry, index) => !isCopied(entry, index)).length,
    );
    setCopied(undefined);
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
    else setHasFailed(true);
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="manual-entry-title"
        onClose={onClose}
        className={dialogClass("lg")}
      >
          <DialogHeader
            titleId="manual-entry-title"
            title="Pedir autorización"
            onClose={() => dialogRef.current?.close()}
          />
          <p className="text-sm leading-6 text-muted">
            Elegí a quién visita. La casa recibe el pedido y responde.{" "}
            {isSamePerson ? history : null}
          </p>
          {copied ? (
            <p className="mt-1 text-sm leading-6 text-muted">
              La casa, los acompañantes y la patente son los de la visita
              anunciada. Revisalos.
            </p>
          ) : null}

          {/* El pie va fuera de la grilla: adentro no podría quedar pegado abajo. */}
          <form className="mt-4" onSubmit={handleSubmit}>
            <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={entryType === "pedestrian"}
                  onClick={() => {
                    setEntryType("pedestrian");
                    setHasChosenType(true);
                  }}
                  className={[
                    "rounded-control border-2 px-4 py-3 text-left transition active:scale-[0.98]",
                    entryType === "pedestrian"
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface",
                  ].join(" ")}
                >
                  <p className="text-base font-semibold text-ink">Peatonal</p>
                  <p className="text-sm text-muted">Ingreso sin vehículo</p>
                </button>

                <button
                  type="button"
                  aria-pressed={entryType === "vehicle"}
                  onClick={() => {
                    setEntryType("vehicle");
                    setHasChosenType(true);
                  }}
                  className={[
                    "rounded-control border-2 px-4 py-3 text-left transition active:scale-[0.98]",
                    entryType === "vehicle"
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface",
                  ].join(" ")}
                >
                  <p className="text-base font-semibold text-ink">Vehicular</p>
                  <p className="text-sm text-muted">Con patente y carnet</p>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setScanTarget("visitor")}
                className={buttonClass("secondary", "w-full")}
              >
                <ScanText aria-hidden className="h-5 w-5" />
                Leer DNI
              </button>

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
                  <label
                    htmlFor="manual-entry-resident"
                    className={labelClass}
                  >
                    A quién visita
                  </label>
                  <select
                    id="manual-entry-resident"
                    required
                    value={residentId}
                    onChange={(e) => setResidentId(e.target.value)}
                    className={fieldClass}
                  >
                    <option value="">Seleccionar residente</option>
                    {residents.map((resident) => (
                      <option key={resident.id} value={resident.id}>
                        {residentLabel(resident)}
                      </option>
                    ))}
                  </select>
                  {residentsError ? (
                    <p role="alert" className="text-sm text-no">
                      No se pudieron cargar los residentes. {residentsError}
                    </p>
                  ) : null}
                </div>
              </div>

              {isVehicleEntry ? (
                <VehicleFields
                  key={scanned?.documentId}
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
                  documentPhoto={scanned?.image}
                  stationId={isSamePerson ? stationId : undefined}
                  expectedPlate={copied?.vehiclePlate}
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

            <div>
              {/* En pantallas angostas repetiría lo que se acaba de escribir. */}
              <div className="hidden rounded-control bg-subtle p-5 xl:block">
                <p className="text-base font-semibold text-ink">Resumen</p>
                <div className="mt-3 space-y-2 wrap-anywhere text-sm text-body">
                  <p>
                    <span className="font-semibold">Tipo:</span>{" "}
                    {isVehicleEntry ? "Vehicular" : "Peatonal"}
                  </p>
                  <p>
                    <span className="font-semibold">Principal:</span>{" "}
                    {[firstName, lastName].filter(Boolean).join(" ") || "Sin datos"}
                  </p>
                  <p>
                    <span className="font-semibold">DNI:</span>{" "}
                    {documentId || "Sin dato"}
                  </p>
                  <p>
                    <span className="font-semibold">Residente:</span>{" "}
                    {selectedResident
                      ? residentLabel(selectedResident)
                      : "Sin seleccionar"}
                  </p>
                  {isVehicleEntry ? (
                    <p>
                      <span className="font-semibold">Patente:</span>{" "}
                      {vehicle.plate || "Sin dato"}
                    </p>
                  ) : null}
                  <p>
                    <span className="font-semibold">Acompañantes:</span>{" "}
                    {companionsCount}
                  </p>
                </div>
              </div>

              {!canSubmit ? (
                <p className="text-sm text-muted xl:mt-4">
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
            </div>

            </div>

              <DialogFooter>
                {hasFailed && error && !isSubmitting ? (
                  <p role="alert" className="mb-2 text-sm font-semibold text-no">
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                  className={buttonClass("primary", "w-full", "lg")}
                >
                  {isSubmitting ? "Registrando..." : "Registrar y pedir autorización"}
                </button>
              </DialogFooter>
          </form>
      </dialog>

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
    <label className={labelClass}>
      {label}
      <input
        type="text"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-2 ${fieldClass}`}
      />
    </label>
  );
}
