"use client";

import { useState } from "react";
import { findNoteProblem } from "@/lib/visits";
import { NoteField } from "@/shared/ui/note-field";

type RejectFormProps = {
  onReject: (note: string) => Promise<void>;
  onBack: () => void;
};

/** Confirma el rechazo de la guardia y, si quiere, deja el motivo a la vista de la casa. */
export function RejectForm({ onReject, onBack }: RejectFormProps) {
  const [note, setNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleReject() {
    setIsSaving(true);
    await onReject(note);
    setIsSaving(false);
  }

  return (
    <div className="mt-4">
      <NoteField
        label="Motivo del rechazo (opcional)"
        placeholder="Por ejemplo: no coincide la foto"
        value={note}
        onChange={setNote}
      />
      <p className="mt-2 text-sm leading-6 text-[#666670]">
        No va a poder entrar. Le avisamos a la casa con este motivo.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isSaving || findNoteProblem(note) !== null}
          onClick={handleReject}
          className="min-h-12 rounded-2xl bg-red-700 px-4 text-sm font-medium text-white transition hover:bg-red-800 disabled:opacity-60"
        >
          {isSaving ? "Rechazando..." : "Rechazar ingreso"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onBack}
          className="min-h-12 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
        >
          Volver
        </button>
      </div>
    </div>
  );
}
