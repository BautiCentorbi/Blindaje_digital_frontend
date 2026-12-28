"use client";

import { useEffect, useRef, useState } from "react";
import { NotebookPen } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import { addGuardNote } from "@/lib/api/log";
import { findNoteProblem } from "@/lib/visits";
import { CloseButton } from "@/shared/ui/close-button";
import { NoteField } from "@/shared/ui/note-field";

const CONFIRMATION_MS = 5_000;

type GuardNoteButtonProps = {
  /** Donde ya hay otra acción principal. */
  isSecondary?: boolean;
  className?: string;
};

/** Escribe una novedad desde cualquier pantalla; queda en la bitácora. */
export function GuardNoteButton({
  isSecondary = false,
  className = "",
}: GuardNoteButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Vive acá y no en la ventana: si se cierra sin querer, no se pierde lo escrito.
  const [note, setNote] = useState("");
  const [isImportant, setIsImportant] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSaved) return;
    const timer = setTimeout(() => setIsSaved(false), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [isSaved]);

  function handleOpen() {
    setIsSaved(false);
    setError(null);
    dialogRef.current?.showModal();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await addGuardNote(note, isImportant);
      setNote("");
      setIsImportant(false);
      setIsSaved(true);
      dialogRef.current?.close();
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={[
          "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-medium transition",
          isSecondary
            ? "border border-[#e4e4ea] bg-white text-[#4f4f59] hover:border-violet-200 hover:text-[#6D28D9]"
            : "bg-[#6D28D9] text-white hover:bg-violet-700",
          className,
        ].join(" ")}
      >
        <NotebookPen aria-hidden className="h-5 w-5" />
        Escribir novedad
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="guard-note-title"
        className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
      >
        <div className="flex items-start justify-between gap-4">
          <h3
            id="guard-note-title"
            className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
          >
            Escribir novedad
          </h3>
          <CloseButton onClick={() => dialogRef.current?.close()} />
        </div>
        <form onSubmit={handleSubmit} className="mt-5">
          <NoteField
            label="¿Qué pasó?"
            placeholder="Por ejemplo: se cortó la luz del portón"
            rows={4}
            maxLength={500}
            value={note}
            onChange={setNote}
          />
          <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-base font-medium text-[#1f1f24]">
            <input
              type="checkbox"
              checked={isImportant}
              onChange={(event) => setIsImportant(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#6D28D9]"
            />
            <span>
              Es importante
              <span className="block text-sm font-normal leading-6 text-[#666670]">
                Le llega a la administración como notificación en el teléfono.
              </span>
            </span>
          </label>
          <p className="mt-3 text-sm leading-6 text-[#666670]">
            Queda en la bitácora con tu nombre y la hora. No se puede editar ni
            borrar.
          </p>
          {error ? (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={
              isSaving || !note.trim() || findNoteProblem(note) !== null
            }
            className="mt-5 min-h-12 w-full rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {isSaving ? "Guardando..." : "Guardar novedad"}
          </button>
        </form>
      </dialog>

      <div role="status">
        {isSaved ? (
          <p className="fixed left-1/2 top-4 z-[70] w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-900 shadow-lg">
            La novedad quedó guardada en la bitácora.
          </p>
        ) : null}
      </div>
    </>
  );
}
