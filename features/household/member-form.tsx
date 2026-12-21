"use client";

import { useId, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  addMember,
  type HouseholdMember,
  type NewMemberInput,
} from "@/lib/api/household";
import { isValidDocument, onlyDigits } from "@/lib/visits";
import { isValidPin, PinInput } from "./pin-input";

type MemberFormProps = {
  submitLabel: string;
  /** Recibe también el PIN, para poder entrar directo después del alta. */
  onAdded: (member: HouseholdMember, pin: string) => void | Promise<void>;
  /** Falló el alta o lo que sigue: la persona pudo quedar creada igual. */
  onFailed?: () => void;
};

export function MemberForm({ submitLabel, onAdded, onFailed }: MemberFormProps) {
  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const canSubmit =
    fullName.trim().length >= 2 &&
    isValidPin(pin) &&
    (!documentId || isValidDocument(documentId));

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const input: NewMemberInput = {
        fullName,
        relationship,
        document: onlyDigits(documentId) || undefined,
        pin,
      };
      const member = await addMember(input);
      setFullName("");
      setRelationship("");
      setDocumentId("");
      setPin("");
      await onAdded(member, pin);
    } catch (cause) {
      setError(getErrorMessage(cause));
      onFailed?.();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Nombre y apellido"
        value={fullName}
        onChange={setFullName}
        maxLength={100}
      />
      <TextField
        label="Vínculo (opcional)"
        value={relationship}
        onChange={setRelationship}
        placeholder="Por ejemplo, hijo menor"
        maxLength={50}
      />
      <TextField
        label="DNI (opcional)"
        value={documentId}
        onChange={setDocumentId}
        inputMode="numeric"
        hint="Con el DNI cargado, la guardia registra su ingreso sin pedir autorización."
      />
      <PinInput label="PIN de 4 a 6 números" value={pin} onChange={setPin} isNew />

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!canSubmit || isSaving}
        className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving ? "Guardando..." : submitLabel}
      </button>
    </form>
  );
}

function TextField({
  label,
  value,
  onChange,
  hint,
  ...inputProps
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  inputMode?: "numeric";
  placeholder?: string;
  maxLength?: number;
}) {
  const id = useId();

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-[#2f2f37]">
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-sm leading-6 text-[#666670]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
