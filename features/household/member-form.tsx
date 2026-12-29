"use client";

import { useId, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  addMember,
  type HouseholdMember,
  type NewMemberInput,
} from "@/lib/api/household";
import { isValidDocument, onlyDigits } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { Notice } from "@/shared/ui/notice";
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

      {error ? <Notice tone="error">{error}</Notice> : null}

      <button
        type="submit"
        disabled={!canSubmit || isSaving}
        className={buttonClass("primary", "w-full", "lg")}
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
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClass}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-sm leading-6 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
