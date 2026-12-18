"use client";

import { useId, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { changeOwnPassword } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-context";
import { CloseButton } from "@/shared/ui/close-button";

const MIN_LENGTH = 10;

/** Cambio de la contraseña de quien administra; las de las demás cuentas se generan en la lista. */
export function OwnPasswordCard() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  return (
    <section className="rounded-[24px] border border-[#e7e7ee] bg-white p-5">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
        Tu contraseña
      </h2>
      <p role="status" className="mt-1 text-sm leading-6 text-[#666670]">
        {isChanged
          ? "Se cambió. Tus sesiones en otros dispositivos quedaron cerradas."
          : "Si la olvidás, otro administrador te puede generar una nueva. Si sos el único, creá otro en Cuenta nueva."}
      </p>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          dialogRef.current?.showModal();
        }}
        className="mt-4 min-h-12 w-full rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
      >
        Cambiar mi contraseña
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="own-password-title"
        onClose={() => setIsOpen(false)}
        className="m-auto w-[min(460px,calc(100vw-2rem))] rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
      >
        <div className="flex items-start justify-between gap-4">
          <h3
            id="own-password-title"
            className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
          >
            Cambiar mi contraseña
          </h3>
          <CloseButton onClick={() => dialogRef.current?.close()} />
        </div>
        {/* Al cerrar se borra lo escrito. */}
        {isOpen ? (
          <OwnPasswordForm
            onChanged={() => {
              setIsChanged(true);
              dialogRef.current?.close();
            }}
          />
        ) : null}
      </dialog>
    </section>
  );
}

function OwnPasswordForm({ onChanged }: { onChanged: () => void }) {
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeated, setRepeated] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function findProblem() {
    if (!current) return "Falta la contraseña actual.";
    if (next.length < MIN_LENGTH) {
      return `La contraseña nueva debe tener al menos ${MIN_LENGTH} caracteres.`;
    }
    if (next === current) return "La nueva tiene que ser distinta de la actual.";
    return next === repeated ? null : "Las dos contraseñas nuevas no coinciden.";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = findProblem();
    setError(problem);
    if (problem || isSaving) return;

    setIsSaving(true);
    try {
      await changeOwnPassword(current, next);
      onChanged();
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
      {/* Para que el administrador de contraseñas del navegador sepa qué cuenta actualizar. */}
      <input
        type="text"
        autoComplete="username"
        value={user?.email ?? ""}
        readOnly
        hidden
      />
      <PasswordField
        label="Contraseña actual"
        autoComplete="current-password"
        isVisible={isVisible}
        value={current}
        onChange={setCurrent}
      />
      <PasswordField
        label={`Contraseña nueva, de ${MIN_LENGTH} caracteres o más`}
        autoComplete="new-password"
        isVisible={isVisible}
        value={next}
        onChange={setNext}
      />
      <PasswordField
        label="Repetí la contraseña nueva"
        autoComplete="new-password"
        isVisible={isVisible}
        value={repeated}
        onChange={setRepeated}
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-[#1f1f24]">
        <input
          type="checkbox"
          checked={isVisible}
          onChange={(event) => setIsVisible(event.target.checked)}
          className="h-5 w-5 accent-[#6D28D9]"
        />
        Mostrar las contraseñas
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isSaving}
        className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
      >
        {isSaving ? "Cambiando..." : "Cambiar contraseña"}
      </button>
    </form>
  );
}

function PasswordField({
  label,
  autoComplete,
  isVisible,
  value,
  onChange,
}: {
  label: string;
  autoComplete: string;
  isVisible: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-[#2f2f37]">
        {label}
      </label>
      <input
        id={id}
        type={isVisible ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={200}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );
}
