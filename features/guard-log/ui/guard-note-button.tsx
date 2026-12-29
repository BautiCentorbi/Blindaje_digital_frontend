"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { NotebookPen } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import { addGuardNote } from "@/lib/api/log";
import { findNoteProblem } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { dialogClass, DialogFooter, DialogHeader } from "@/shared/ui/dialog";
import { NoteField } from "@/shared/ui/note-field";

const CONFIRMATION_MS = 5_000;

const subscribeToNothing = () => () => {};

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
  /** En el servidor no hay dónde colgar el aviso. */
  const isClient = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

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
        className={buttonClass(
          isSecondary ? "secondary" : "primary",
          className,
        )}
      >
        <NotebookPen aria-hidden className="h-5 w-5" />
        Escribir novedad
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="guard-note-title"
        className={dialogClass("sm")}
      >
        <DialogHeader
          titleId="guard-note-title"
          title="Escribir novedad"
          onClose={() => dialogRef.current?.close()}
        />
        <form onSubmit={handleSubmit} className="mt-2">
          <NoteField
            label="¿Qué pasó?"
            placeholder="Por ejemplo: se cortó la luz del portón"
            rows={4}
            maxLength={500}
            value={note}
            onChange={setNote}
          />
          <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-base font-semibold text-ink">
            <input
              type="checkbox"
              checked={isImportant}
              onChange={(event) => setIsImportant(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
            />
            <span>
              Es importante
              <span className="block text-sm font-normal leading-6 text-muted">
                Le llega a la administración como notificación en el teléfono.
              </span>
            </span>
          </label>
          <p className="mt-3 text-sm leading-6 text-muted">
            Queda en la bitácora con tu nombre y la hora. No se puede editar ni
            borrar.
          </p>
          {error ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-no">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <button
              type="submit"
              disabled={
                isSaving || !note.trim() || findNoteProblem(note) !== null
              }
              className={buttonClass("primary", "w-full")}
            >
              {isSaving ? "Guardando..." : "Guardar novedad"}
            </button>
          </DialogFooter>
        </form>
      </dialog>

      {/* En el cuerpo de la página: dentro de la barra del teléfono quedaría bajo la de arriba. */}
      {isClient
        ? createPortal(
            <div role="status">
              {isSaved ? (
                <p className="fixed left-1/2 top-4 z-[70] w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 rounded-card bg-ok-soft px-4 py-3 text-center text-sm font-semibold text-ok-strong shadow-raised">
                  La novedad quedó guardada en la bitácora.
                </p>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
