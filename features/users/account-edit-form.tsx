"use client";

import { useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import type { Account, AccountChanges } from "@/lib/api/users";
import { fieldClass, labelClass, nameLabels, UnitInput } from "./account-form";

type AccountEditFormProps = {
  account: Account;
  onSave: (changes: AccountChanges) => Promise<void>;
  onCancel: () => void;
};

/** Corrige un error de carga. Lo que ya quedó en la Bitácora sigue como estaba. */
export function AccountEditForm({
  account,
  onSave,
  onCancel,
}: AccountEditFormProps) {
  const isResidence = account.role === "RESIDENT";
  const [fullName, setFullName] = useState(account.fullName);
  const [unit, setUnit] = useState(account.unit ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      // Solo lo que se tocó, para no pisar lo que haya corregido otro administrador.
      await onSave({
        ...(fullName === account.fullName ? {} : { fullName }),
        ...(!isResidence || unit === account.unit ? {} : { unit }),
      });
    } catch (cause) {
      setError(getErrorMessage(cause));
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-4 rounded-2xl bg-[#f4f4f8] p-4"
    >
      {isResidence ? <UnitInput value={unit} onChange={setUnit} /> : null}
      <label className={labelClass}>
        {/* Las personas de la casa no se renombran: este es el nombre de la cuenta. */}
        {isResidence ? "Nombre que ve la guardia" : nameLabels[account.role]}
        <input
          name="fullName"
          required
          minLength={2}
          maxLength={100}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className={fieldClass}
        />
      </label>
      <p className="text-sm leading-6 text-[#4f4f59]">
        El usuario para ingresar no cambia. Las visitas cerradas y lo ya
        anotado en la Bitácora quedan como estaban.
      </p>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-11 rounded-2xl bg-[#18181b] px-4 text-sm font-medium text-white disabled:opacity-60"
        >
          {isSaving ? "Guardando..." : "Guardar cambios"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="min-h-11 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59] disabled:opacity-60"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
