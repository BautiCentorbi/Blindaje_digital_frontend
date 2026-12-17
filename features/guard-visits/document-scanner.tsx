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
import { CloseButton } from "@/shared/ui/close-button";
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

const secondaryButton =
  "min-h-12 w-full rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]";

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
      className="m-auto max-h-[94dvh] w-[min(560px,calc(100vw-1.5rem))] overflow-y-auto rounded-[28px] bg-white p-5 text-[#1f1f24] backdrop:bg-[#18181b]/50 sm:p-6"
    >
      <div className="sticky -top-5 z-10 flex items-start justify-between gap-4 bg-white -mx-5 -mt-5 px-5 pb-2 pt-5 sm:-mx-6 sm:-top-6 sm:-mt-6 sm:px-6 sm:pt-6">
        <h3
          id="scanner-title"
          className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
        >
          Leer DNI
        </h3>
        <CloseButton onClick={onClose} />
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      {phase === "camera" ? (
        <div className="mt-3 space-y-3">
          {hasCamera ? (
            <>
              <p className="text-sm leading-6 text-[#666670]">
                Apuntá al código de barras a unos 20 cm. Se lee solo.
              </p>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] w-full rounded-2xl bg-black object-contain"
              />
              {camera?.zoom ? (
                <ZoomSlider zoom={camera.zoom} onChange={changeZoom} />
              ) : null}
              {camera && camera.cameraIds.length > 1 ? (
                <button
                  type="button"
                  onClick={showNextCamera}
                  className={secondaryButton}
                >
                  No enfoca: probar otra cámara ({cameraPosition + 1} de{" "}
                  {camera.cameraIds.length})
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleCapture}
                className={secondaryButton}
              >
                No toma el código: leer el texto
              </button>
            </>
          ) : (
            <p className="text-sm leading-6 text-[#666670]">
              No hay cámara disponible, o falta darle permiso al navegador.
            </p>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <label
              className={`${secondaryButton} flex cursor-pointer items-center justify-center focus-within:ring-4 focus-within:ring-violet-500/20`}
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
        <p role="status" className="py-16 text-center text-sm text-[#4f4f59]">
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
            <p className="text-sm leading-6 text-[#666670]">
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
            className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {isSending ? "Buscando..." : "Continuar"}
          </button>
          <button type="button" onClick={showCamera} className={secondaryButton}>
            Volver a la cámara
          </button>
        </form>
      ) : null}

      <p className="mt-4 text-sm leading-6 text-[#666670]">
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
    <label className="block space-y-2 text-sm font-medium text-[#2f2f37]">
      <span>{label}</span>
      <input
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base font-normal text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
    </label>
  );
}
