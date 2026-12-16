"use client";

import { useEffect, useRef, useState } from "react";
import { CloseButton } from "@/shared/ui/close-button";

export type Secret = {
  title: string;
  /** Lo que hay que entregarle a la persona, por ejemplo usuario y contraseña. */
  entries: { label: string; value: string }[];
};

type SecretDialogProps = {
  secret: Secret;
  onClose: () => void;
};

/** Muestra una clave recién generada: el servidor no puede volver a mostrarla. */
export function SecretDialog({ secret, onClose }: SecretDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function copy() {
    const text = secret.entries
      .map(({ label, value }) => `${label}: ${value}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Copiado.");
    } catch {
      setCopyStatus("No se pudo copiar. Anotalo a mano.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="secret-title"
      onClose={onClose}
      className="m-auto w-[min(460px,calc(100vw-2rem))] rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
    >
      <div className="flex items-start justify-between gap-4">
        <h3
          id="secret-title"
          className="text-xl font-semibold tracking-[-0.02em] text-[#18181b]"
        >
          {secret.title}
        </h3>
        <CloseButton onClick={() => dialogRef.current?.close()} />
      </div>
      <p className="mt-2 text-sm leading-6 text-[#666670]">
        Entregásela solo a esa persona. Cuando cierres no se puede volver a ver;
        si se pierde, se genera otra.
      </p>

      <dl className="mt-4 space-y-3 rounded-2xl bg-[#f4f4f8] p-4">
        {secret.entries.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-[#666670]">{label}</dt>
            <dd className="select-all break-all font-mono text-lg text-[#18181b]">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <p role="status" className="mt-3 min-h-5 text-sm text-[#4f4f59]">
        {copyStatus}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={copy}
          className="min-h-12 rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700"
        >
          Copiar
        </button>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="min-h-12 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
        >
          Ya la guardé
        </button>
      </div>
    </dialog>
  );
}
