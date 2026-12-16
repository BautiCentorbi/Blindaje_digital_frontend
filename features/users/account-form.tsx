"use client";

import { useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { createAccount, type Account, type AccountRole } from "@/lib/api/users";

const roles: { value: AccountRole; label: string }[] = [
  { value: "RESIDENT", label: "Residencia" },
  { value: "GUARD", label: "Guardia" },
  { value: "SUPERVISOR", label: "Supervisor" },
];

const labelClass = "block text-sm font-medium text-[#2f2f37]";
const fieldClass =
  "mt-2 h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10";

type AccountFormProps = {
  onCreated: (account: Account, password: string) => void;
};

export function AccountForm({ onCreated }: AccountFormProps) {
  const [role, setRole] = useState<AccountRole>("RESIDENT");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isResidence = role === "RESIDENT";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setIsSaving(true);
    setError(null);
    try {
      const { user, password } = await createAccount({
        role,
        fullName: String(data.get("fullName")),
        username: String(data.get("username")),
        unit: isResidence ? String(data.get("unit")) : undefined,
      });
      form.reset();
      onCreated(user, password);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-[24px] border border-[#e7e7ee] bg-white p-5"
    >
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
        Cuenta nueva
      </h2>

      <label className={labelClass}>
        Tipo
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as AccountRole)}
          className={fieldClass}
        >
          {roles.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {isResidence ? (
        <label className={labelClass}>
          Casa o unidad
          <input
            name="unit"
            required
            maxLength={50}
            placeholder="Casa 22"
            className={fieldClass}
          />
        </label>
      ) : null}

      <label className={labelClass}>
        {isResidence ? "Nombre de la residencia" : "Nombre y apellido"}
        <input
          name="fullName"
          required
          minLength={2}
          maxLength={100}
          placeholder={isResidence ? "Residencia Gómez" : undefined}
          className={fieldClass}
        />
      </label>

      <label className={labelClass}>
        Usuario para ingresar
        <input
          name="username"
          required
          minLength={3}
          maxLength={50}
          autoCapitalize="none"
          autoComplete="off"
          placeholder={isResidence ? "casa22" : undefined}
          className={fieldClass}
        />
      </label>

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSaving}
        className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
      >
        {isSaving ? "Creando..." : "Crear cuenta"}
      </button>
    </form>
  );
}
