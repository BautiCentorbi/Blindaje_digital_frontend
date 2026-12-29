"use client";

import { useState } from "react";
import { findNoteProblem } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { NoteField } from "@/shared/ui/note-field";

type RejectFormProps = {
  /** El motivo de un intento que no salió. */
  initialNote?: string;
  onReject: (note: string) => Promise<void>;
  onBack: () => void;
};

/** Confirma el rechazo de la guardia y, si quiere, deja el motivo a la vista de la casa. */
export function RejectForm({
  initialNote = "",
  onReject,
  onBack,
}: RejectFormProps) {
  const [note, setNote] = useState(initialNote);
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
      <p className="mt-2 text-sm leading-6 text-muted">
        No va a poder entrar. Le avisamos a la casa con este motivo.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isSaving || findNoteProblem(note) !== null}
          onClick={handleReject}
          className={buttonClass("dangerConfirm")}
        >
          {isSaving ? "Rechazando..." : "Rechazar ingreso"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onBack}
          className={buttonClass("secondary")}
        >
          Volver
        </button>
      </div>
    </div>
  );
}
