"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { getErrorMessage } from "@/lib/api/client";
import { announceVisit } from "@/lib/api/visits";
import { findNoteProblem, isValidDocument, onlyDigits } from "@/lib/visits";
import { CompanionsForm } from "@/shared/ui/companions-form";
import { NoteField } from "@/shared/ui/note-field";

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
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-xl">
      <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
        ¿Quién viene?
      </h2>
      <p className="mt-1 text-sm leading-6 text-[#666670]">
        La guardia compara estos datos con el documento y la deja pasar, sin
        pedirte autorización otra vez.
      </p>

      <div className="mt-6 space-y-5">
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
        <div className="grid grid-cols-2 gap-3">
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
        <p className="text-sm text-[#666670]">
          Puede entrar desde 12 horas antes hasta 12 horas después.
        </p>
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

      {error ? (
        <p role="alert" className="mt-5 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-12 rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
        >
          {isSaving ? "Anunciando..." : "Anunciar visita"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/residentes")}
          className="min-h-12 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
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
      <label htmlFor={id} className="text-sm font-medium text-[#2f2f37]">
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full min-w-0 rounded-2xl border border-[#dddde6] bg-white px-4 text-base text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );
}
