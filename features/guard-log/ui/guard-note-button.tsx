"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { NotebookPen } from "lucide-react";
import {
  ResidenceSelect,
  residenceName,
  useResidents,
} from "@/features/announcements/residence-select";
import { getErrorMessage } from "@/lib/api/client";
import { addGuardNote, type NoteRecipient } from "@/lib/api/log";
import { useAuth } from "@/lib/auth/auth-context";
import { findNoteProblem } from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { dialogClass, DialogFooter, DialogHeader } from "@/shared/ui/dialog";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { NoteField } from "@/shared/ui/note-field";

const CONFIRMATION_MS = 5_000;
/** Lo que tarda en habilitarse el envío: un doble toque no puede revisar y enviar a la vez. */
const REVIEW_MS = 600;

const recipients: { value: NoteRecipient; label: string }[] = [
  { value: "NOBODY", label: "Nadie, solo queda en la bitácora" },
  { value: "GUARDS", label: "A los guardias" },
  { value: "ALL_RESIDENCES", label: "A todas las residencias" },
  { value: "RESIDENCE", label: "A una residencia" },
];

const subscribeToNothing = () => () => {};

type GuardNoteButtonProps = {
  /** Donde ya hay otra acción principal. */
  isSecondary?: boolean;
  className?: string;
};

/**
 * Escribe una novedad desde cualquier pantalla; queda en la bitácora. El personal puede marcarla
 * como importante; la administración elige a quién avisar.
 */
export function GuardNoteButton({
  isSecondary = false,
  className = "",
}: GuardNoteButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Vive acá y no en la ventana: si se cierra sin querer, no se pierde lo escrito.
  const [note, setNote] = useState("");
  const [isImportant, setIsImportant] = useState(false);
  const [to, setTo] = useState<NoteRecipient>("NOBODY");
  const [title, setTitle] = useState("");
  const [residentId, setResidentId] = useState("");
  /** El mismo hasta que se envía o cambia el contenido: reintentar no lo manda dos veces. */
  const requestId = useRef<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isReviewed, setIsReviewed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  /** Qué se hizo, mientras se muestra la confirmación. */
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** En el servidor no hay dónde colgar el aviso. */
  const isClient = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  const fieldId = useId();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin_global";
  const isForResidences =
    isAdmin && (to === "ALL_RESIDENCES" || to === "RESIDENCE");
  const residence = useResidents(isAdmin && to === "RESIDENCE");
  const recipient = residence.residents.find(
    ({ id }) => String(id) === residentId,
  );
  const isComplete =
    note.trim() !== "" &&
    findNoteProblem(note) === null &&
    (!isForResidences || title.trim() !== "") &&
    (!isAdmin || to !== "RESIDENCE" || recipient !== undefined);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(null), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [saved]);

  useEffect(() => {
    if (!isConfirming) return;
    const timer = setTimeout(() => setIsReviewed(true), REVIEW_MS);
    return () => clearTimeout(timer);
  }, [isConfirming]);

  /** Lo que se cambia es otro envío y hay que volver a revisarlo. */
  function edit<T>(change: (value: T) => void) {
    return (value: T) => {
      requestId.current = null;
      setIsConfirming(false);
      change(value);
    };
  }

  function handleOpen() {
    setSaved(null);
    setError(null);
    setIsConfirming(false);
    dialogRef.current?.showModal();
  }

  /** A las residencias solo revisa: se envía con el botón de la confirmación. */
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !isComplete) return;
    if (!isForResidences) {
      handleSend();
    } else if (!isConfirming) {
      setIsReviewed(false);
      setIsConfirming(true);
    }
  }

  async function handleSend() {
    setIsSaving(true);
    setError(null);
    try {
      if (!isAdmin) {
        await addGuardNote({ note, important: isImportant });
      } else if (!isForResidences) {
        await addGuardNote({ note, to });
      } else {
        requestId.current ??= crypto.randomUUID();
        await addGuardNote({
          note,
          to,
          title,
          requestId: requestId.current,
          residentId: to === "RESIDENCE" ? recipient?.id : undefined,
        });
      }
      setSaved(confirmationText());
      requestId.current = null;
      setNote("");
      setIsImportant(false);
      setTo("NOBODY");
      setTitle("");
      setResidentId("");
      setIsConfirming(false);
      dialogRef.current?.close();
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  function confirmationText() {
    if (isForResidences) {
      const who =
        to === "RESIDENCE" && recipient
          ? residenceName(recipient)
          : "todas las residencias";
      return `El comunicado se envió a ${who} y quedó en la bitácora.`;
    }
    return isAdmin && to === "GUARDS"
      ? "Se avisó a los guardias y quedó en la bitácora."
      : "La novedad quedó guardada en la bitácora.";
  }

  function submitText() {
    if (isSaving) return "Guardando...";
    if (isForResidences) return "Revisar y enviar";
    return isAdmin && to === "GUARDS"
      ? "Avisar a los guardias"
      : "Guardar novedad";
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
            onChange={edit(setNote)}
          />
          {isAdmin ? (
            <>
              <fieldset className="mt-4">
                <legend className={labelClass}>¿A quién avisar?</legend>
                {recipients.map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-ink"
                  >
                    <input
                      type="radio"
                      name={`${fieldId}-to`}
                      checked={to === option.value}
                      onChange={() => edit(setTo)(option.value)}
                      className="h-5 w-5 shrink-0 accent-brand"
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
              {to === "RESIDENCE" ? (
                <div className="mt-3 space-y-2">
                  <label htmlFor={`${fieldId}-residence`} className={labelClass}>
                    Residencia
                  </label>
                  <ResidenceSelect
                    {...residence}
                    emptyLabel="Elegí la residencia"
                    id={`${fieldId}-residence`}
                    value={residentId}
                    onChange={(event) =>
                      edit(setResidentId)(event.target.value)
                    }
                    className={fieldClass}
                  />
                </div>
              ) : null}
              {isForResidences ? (
                <div className="mt-3 space-y-2">
                  <label htmlFor={`${fieldId}-title`} className={labelClass}>
                    Título
                  </label>
                  <input
                    id={`${fieldId}-title`}
                    value={title}
                    onChange={(event) => edit(setTitle)(event.target.value)}
                    maxLength={80}
                    placeholder="Por ejemplo: corte de agua el jueves"
                    className={fieldClass}
                  />
                </div>
              ) : null}
            </>
          ) : (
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
          )}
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
            <div role="status">
              {isForResidences && isConfirming ? (
                <p className="mb-3 rounded-control bg-wait-soft px-3 py-2 text-sm leading-6 text-ink wrap-anywhere">
                  {to === "RESIDENCE" && recipient
                    ? `Este texto lo van a leer las personas de ${residenceName(recipient)}, como comunicado.`
                    : "Este texto lo van a leer todas las residencias del barrio, como comunicado."}{" "}
                  Después no se puede editar ni borrar.
                </p>
              ) : null}
            </div>
            {isForResidences && isConfirming ? (
              <>
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!isReviewed || isSaving}
                  className={buttonClass("primary", "w-full")}
                >
                  {isSaving
                    ? "Enviando..."
                    : to === "RESIDENCE"
                      ? "Enviar a la residencia"
                      : "Enviar a todas las residencias"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirming(false)}
                  disabled={!isReviewed || isSaving}
                  className={buttonClass("secondary", "mt-2 w-full")}
                >
                  Seguir editando
                </button>
              </>
            ) : (
              <button
                type="submit"
                disabled={isSaving || !isComplete}
                className={buttonClass("primary", "w-full")}
              >
                {submitText()}
              </button>
            )}
          </DialogFooter>
        </form>
      </dialog>

      {/* En el cuerpo de la página: dentro de la barra del teléfono quedaría bajo la de arriba. */}
      {isClient
        ? createPortal(
            <div role="status">
              {saved ? (
                <p className="fixed left-1/2 top-4 z-[70] w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 rounded-card bg-ok-soft px-4 py-3 text-center text-sm font-semibold text-ok-strong shadow-raised wrap-anywhere">
                  {saved}
                </p>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
