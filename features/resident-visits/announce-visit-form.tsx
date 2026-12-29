"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Car, UserRound } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import { announceVisit } from "@/lib/api/visits";
import { findNoteProblem, isValidDocument, onlyDigits } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { CompanionsForm } from "@/shared/ui/companions-form";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { NoteField } from "@/shared/ui/note-field";
import { Notice } from "@/shared/ui/notice";
import { PanelCard } from "@/shared/ui/panel-card";

const pad = (value: number) => String(value).padStart(2, "0");
const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function nextHour() {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
}

const emptyCompanions = Array.from({ length: 4 }, () => ({
  fullName: "",
  documentId: "",
}));

export function AnnounceVisitForm() {
  const router = useRouter();
  const [visitorName, setVisitorName] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [date, setDate] = useState(() => toDateInput(nextHour()));
  const [time, setTime] = useState(() => `${pad(nextHour().getHours())}:00`);
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [companionsCount, setCompanionsCount] = useState(0);
  const [companions, setCompanions] = useState(emptyCompanions);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const activeCompanions = companions.slice(0, companionsCount);

  function findProblem() {
    if (!visitorName.trim()) return "Falta el nombre de la visita.";
    if (!isValidDocument(documentId)) {
      return "El DNI debe tener 7 u 8 números.";
    }
    if (!date || !time) return "Faltan el día o la hora.";
    if (new Date(`${date}T${time}`) <= new Date()) {
      return "Ese horario ya pasó. Elegí uno más adelante.";
    }
    const isComplete = activeCompanions.every(
      (person) => person.fullName.trim() && isValidDocument(person.documentId),
    );
    return isComplete
      ? findNoteProblem(note)
      : "Completá el nombre y el DNI de cada acompañante.";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = findProblem();
    setError(problem);
    if (problem || isSaving) return;

    setIsSaving(true);
    try {
      await announceVisit({
        visitorName,
        visitorDocument: onlyDigits(documentId),
        scheduledAt: new Date(`${date}T${time}`).toISOString(),
        vehiclePlate,
        companions: activeCompanions.map((person) => ({
          name: person.fullName,
          document: onlyDigits(person.documentId),
        })),
        note,
      });
      router.push("/residentes");
    } catch (cause) {
      setError(getErrorMessage(cause));
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto max-w-xl space-y-4"
    >
      <PanelCard
        title="¿Quién viene?"
        description="La guardia compara estos datos con el documento y la deja pasar, sin pedirte autorización otra vez."
        icon={UserRound}
      >
        <div className="mt-4 space-y-4">
          <Field
            label="Nombre y apellido"
            value={visitorName}
            onChange={setVisitorName}
            maxLength={150}
          />
          <Field
            label="DNI"
            value={documentId}
            onChange={setDocumentId}
            inputMode="numeric"
            maxLength={10}
          />
        </div>
      </PanelCard>

      <PanelCard
        title="¿Cuándo?"
        description="Puede entrar desde 12 horas antes hasta 12 horas después."
        icon={CalendarClock}
      >
        <div className="mt-4 grid gap-3 @xs:grid-cols-2">
          <Field
            label="Día"
            type="date"
            min={toDateInput(new Date())}
            value={date}
            onChange={setDate}
          />
          <Field
            label="Hora aproximada"
            type="time"
            value={time}
            onChange={setTime}
          />
        </div>
      </PanelCard>

      <PanelCard
        title="Más datos"
        description="Vehículo, acompañantes y una nota, si hace falta."
        icon={Car}
      >
        <div className="mt-4 space-y-4">
          <Field
            label="Patente, si viene en vehículo"
            value={vehiclePlate}
            onChange={setVehiclePlate}
            autoCapitalize="characters"
            maxLength={15}
          />
          <CompanionsForm
            count={companionsCount}
            companions={companions}
            onChangeCount={setCompanionsCount}
            onChangeCompanion={(index, field, value) =>
              setCompanions((current) =>
                current.map((person, i) =>
                  i === index ? { ...person, [field]: value } : person,
                ),
              )
            }
          />
          <NoteField
            label="Nota para la guardia (opcional)"
            placeholder="Por ejemplo: viene a arreglar el aire"
            value={note}
            onChange={setNote}
          />
        </div>
      </PanelCard>

      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="submit"
          disabled={isSaving}
          className={buttonClass("primary", "", "lg")}
        >
          {isSaving ? "Anunciando..." : "Anunciar visita"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/residentes")}
          className={buttonClass("secondary", "", "lg")}
        >
          Volver
        </button>
      </div>
    </form>
  );
}

type FieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value" | "id" | "className"
> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function Field({ label, onChange, ...inputProps }: FieldProps) {
  const id = useId();

  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldClass} min-w-0`}
      />
    </div>
  );
}
