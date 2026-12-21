"use client";

import { useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { createAccount, type Account, type AccountRole } from "@/lib/api/users";

const roles: { value: AccountRole; label: string }[] = [
  { value: "RESIDENT", label: "Residencia" },
  { value: "GUARD", label: "Guardia" },
  { value: "SUPERVISOR", label: "Supervisor" },
  { value: "STATION", label: "Puesto de lectura" },
  { value: "ADMIN", label: "Administrador" },
];

export const nameLabels: Record<AccountRole, string> = {
  RESIDENT: "Nombre y apellido del propietario",
  GUARD: "Nombre y apellido",
  SUPERVISOR: "Nombre y apellido",
  STATION: "Nombre del puesto",
  ADMIN: "Nombre y apellido",
};

export const labelClass = "block text-sm font-medium text-[#2f2f37]";
export const fieldClass =
  "mt-2 h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10";

type AccountFormProps = {
  onCreated: (account: Account, password: string) => void;
};

export function AccountForm({ onCreated }: AccountFormProps) {
  const [role, setRole] = useState<AccountRole>("RESIDENT");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [unit, setUnit] = useState("");
  /** Vacío mientras nadie lo escriba: se propone uno con el número. */
  const [username, setUsername] = useState<string | null>(null);
  const isResidence = role === "RESIDENT";
  const number = unit.toLowerCase().replace(/[^a-z0-9]/g, "");
  const suggestedUsername = isResidence && number ? `residencia${number}` : "";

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
        unit: isResidence ? unit : undefined,
      });
      form.reset();
      setUnit("");
      setUsername(null);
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

      {role === "STATION" ? (
        <p className="text-sm leading-6 text-[#4f4f59]">
          Un celular, tablet o PC con cámara, fijo en la entrada. Lee el DNI y
          abre el ingreso en la pantalla del guardia. No puede ver ni autorizar
          nada.
        </p>
      ) : null}

      {role === "ADMIN" ? (
        <p className="text-sm leading-6 text-[#4f4f59]">
          Puede hacer todo lo que hacés vos, incluso generarte una contraseña
          nueva si olvidás la tuya, suspenderte o eliminarte. Creala solo para
          alguien de confianza.
        </p>
      ) : null}

      {isResidence ? (
        <UnitInput value={unit} onChange={setUnit} />
      ) : null}

      <label className={labelClass}>
        {nameLabels[role]}
        <input
          name="fullName"
          required
          placeholder={role === "STATION" ? "Entrada principal" : undefined}
          minLength={2}
          maxLength={100}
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
          value={username ?? suggestedUsername}
          onChange={(event) => setUsername(event.target.value)}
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

/** Solo el número: "Residencia" lo agrega cada pantalla. */
export function UnitInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={labelClass}>
      Número
      <span className="mt-2 flex h-12 items-center rounded-2xl border border-[#dddde6] bg-white focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/10">
        <span className="pl-4 text-base font-normal text-[#666670]">
          Residencia
        </span>
        <input
          name="unit"
          required
          maxLength={20}
          autoComplete="off"
          placeholder="12"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-full min-w-0 flex-1 rounded-r-2xl bg-transparent pl-2 pr-4 text-base text-[#1f1f24] outline-none"
        />
      </span>
    </label>
  );
}
