"use client";

import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { rememberCamera } from "@/lib/documents/camera";
import type { ScannedDocument } from "@/lib/documents/parse";
import {
  fileToCanvas,
  readBarcode,
  readText,
  toCanvas,
  toPhoto,
} from "@/lib/documents/read";
import { isValidDocument, onlyDigits } from "@/lib/visits";
import { useBarcodeCamera } from "@/shared/hooks/use-barcode-camera";
import { buttonClass } from "@/shared/ui/button-class";
import { dialogClass, DialogHeader } from "@/shared/ui/dialog";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { ZoomSlider } from "@/shared/ui/zoom-slider";

type DocumentScannerProps = {
  /** Si falla, el motivo se muestra acá y se puede reintentar. */
  onRead: (document: ScannedDocument) => void | Promise<void>;
  onClose: () => void;
};

type Phase = "camera" | "reading" | "review";

const emptyDocument: ScannedDocument = {
  documentId: "",
  firstName: "",
  lastName: "",
};

const secondaryButton = buttonClass("secondary", "w-full");

/** Lee un DNI con la cámara, desde una foto o escribiendo el número. */
export function DocumentScanner({ onRead, onClose }: DocumentScannerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState<Phase>("camera");
  const [draft, setDraft] = useState(emptyDocument);
  const [isFromText, setIsFromText] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function send(document: ScannedDocument) {
    setError(null);
    setIsSending(true);
    try {
      await onRead(document);
    } catch (cause) {
      setDraft(document);
      setPhase("review");
      setError(getErrorMessage(cause));
      setIsSending(false);
    }
  }

  // Mientras la cámara está abierta busca el código de barras, sin tocar nada.
  const {
    videoRef,
    camera,
    cameraPosition,
    hasCamera,
    showNextCamera,
    changeZoom,
  } = useBarcodeCamera({
    isActive: phase === "camera",
    onRead: (found, canvas) => {
      setPhase("reading");
      return send({ ...found, image: toPhoto(canvas) });
    },
  });

  async function read(canvas: HTMLCanvasElement) {
    setError(null);
    setPhase("reading");
    try {
      const exact = await readBarcode(canvas);
      if (exact) return await send({ ...exact, image: toPhoto(canvas) });

      const found = await readText(canvas);
      setDraft(found ? { ...found, image: toPhoto(canvas) } : emptyDocument);
      setIsFromText(Boolean(found));
      if (!found) {
        setError(
          "No se pudo leer el DNI. Probá con más luz y sin reflejos, o escribí el número.",
        );
      }
    } catch (cause) {
      console.error(cause);
      setError("Falló la lectura. Probá de nuevo o escribí el número.");
    }
    setPhase("review");
  }

  function handleCapture() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    if (camera) rememberCamera(camera.cameraId);
    read(toCanvas(video, video.videoWidth, video.videoHeight));
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await read(await fileToCanvas(file));
    } catch {
      setError("Ese archivo no se puede abrir como imagen.");
    }
  }

  function showCamera() {
    setError(null);
    setIsFromText(false);
    setDraft(emptyDocument);
    setPhase("camera");
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="scanner-title"
      onClose={onClose}
      className={dialogClass("md")}
    >
      <DialogHeader titleId="scanner-title" title="Leer DNI" onClose={onClose} />

      {error ? (
        <p role="alert" className="mt-3 rounded-control bg-no-soft px-4 py-3 text-sm font-semibold text-no">
          {error}
        </p>
      ) : null}

      {phase === "camera" ? (
        <div className="mt-3 space-y-3">
          {hasCamera ? (
            <>
              <p className="text-base font-semibold leading-6 text-ink">
                Apuntá al código de barras a unos 20 cm. Se lee solo.
              </p>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] w-full rounded-control bg-black object-contain"
              />
              {camera?.zoom ? (
                <ZoomSlider zoom={camera.zoom} onChange={changeZoom} />
              ) : null}
              <button
                type="button"
                onClick={handleCapture}
                className={buttonClass("highlight", "w-full")}
              >
                No toma el código: leer el texto
              </button>
              {camera && camera.cameraIds.length > 1 ? (
                <button
                  type="button"
                  onClick={showNextCamera}
                  className={buttonClass("ghost", "w-full")}
                >
                  No enfoca: probar otra cámara ({cameraPosition + 1} de{" "}
                  {camera.cameraIds.length})
                </button>
              ) : null}
            </>
          ) : (
            <p className="text-sm leading-6 text-body">
              No hay cámara disponible, o falta darle permiso al navegador.
            </p>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <label
              className={`${secondaryButton} flex cursor-pointer focus-within:ring-4 focus-within:ring-brand/20`}
            >
              Usar una foto
              <input
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={() => setPhase("review")}
              className={secondaryButton}
            >
              Escribir el número
            </button>
          </div>
        </div>
      ) : null}

      {phase === "reading" ? (
        <p role="status" className="animate-pulse py-16 text-center text-base font-semibold text-body">
          Leyendo el DNI...
        </p>
      ) : null}

      {phase === "review" ? (
        <form
          className="mt-3 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isValidDocument(draft.documentId) || isSending) return;
            send({ ...draft, documentId: onlyDigits(draft.documentId) });
          }}
        >
          {isFromText ? (
            <p className="text-sm leading-6 text-body">
              Compará con el DNI antes de seguir: al leer el texto puede haber
              errores.
            </p>
          ) : null}
          <Field
            label="DNI"
            inputMode="numeric"
            value={draft.documentId}
            onChange={(documentId) => setDraft({ ...draft, documentId })}
          />
          {isFromText ? (
            <>
              <Field
                label="Nombre"
                value={draft.firstName}
                onChange={(firstName) => setDraft({ ...draft, firstName })}
              />
              <Field
                label="Apellido"
                value={draft.lastName}
                onChange={(lastName) => setDraft({ ...draft, lastName })}
              />
            </>
          ) : null}

          <button
            type="submit"
            disabled={!isValidDocument(draft.documentId) || isSending}
            className={buttonClass("primary", "w-full")}
          >
            {isSending ? "Buscando..." : "Continuar"}
          </button>
          <button type="button" onClick={showCamera} className={secondaryButton}>
            Volver a la cámara
          </button>
        </form>
      ) : null}

      <p className="mt-4 text-sm leading-6 text-muted">
        La imagen se lee en este dispositivo. No se envía ni se guarda.
      </p>
    </dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: "numeric";
}) {
  return (
    <label className={`${labelClass} space-y-2`}>
      <span>{label}</span>
      <input
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClass}
      />
    </label>
  );
}
