"use client";

import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { sendReading } from "@/lib/api/station";
import { useAuth } from "@/lib/auth/auth-context";
import { playChime, prepareChime } from "@/lib/chime";
import type { ScannedDocument } from "@/lib/documents/parse";
import { useBarcodeCamera } from "@/shared/hooks/use-barcode-camera";
import { useWakeLock } from "@/shared/hooks/use-wake-lock";
import { ZoomSlider } from "@/shared/ui/zoom-slider";

const RESULT_MS = 8_000;
/** Si dejan el DNI apoyado, no se manda una y otra vez. */
const REPEAT_MS = 20_000;
const CAMERA_RETRY_MS = 5_000;

type Status = { tone: "ready" | "done" | "problem"; title: string; detail: string };

const READY: Status = {
  tone: "ready",
  title: "Acercá tu DNI a la cámara",
  detail: "Mostrá el lado del código de barras, a unos 20 cm. Se lee solo.",
};
const SENDING: Status = {
  tone: "ready",
  title: "Leyendo...",
  detail: "Un momento.",
};
const DELIVERED: Status = {
  tone: "done",
  title: "Listo, ya avisamos",
  detail: "Esperá acá. La guardia te va a atender.",
};
const NO_GUARD: Status = {
  tone: "problem",
  title: "No pudimos avisar",
  detail: "La guardia no está conectada. Acercate a la garita.",
};
const NO_CAMERA: Status = {
  tone: "problem",
  title: "La cámara no funciona",
  detail: "Acercate a la garita. Estamos probando de nuevo.",
};

const tones = {
  ready: "bg-[#18181b]",
  done: "bg-emerald-800",
  problem: "bg-red-800",
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Pantalla del dispositivo fijo en la entrada. Solo lee y avisa: quien decide es la guardia. */
export function EntryStationView() {
  const { user, logout } = useAuth();
  const [status, setStatus] = useState(READY);
  const lastSent = useRef({ document: "", at: 0 });
  useWakeLock();

  useEffect(() => {
    window.addEventListener("pointerdown", prepareChime, { once: true });
    return () => window.removeEventListener("pointerdown", prepareChime);
  }, []);

  async function handleRead(document: ScannedDocument) {
    const isRepeated =
      lastSent.current.document === document.documentId &&
      Date.now() - lastSent.current.at < REPEAT_MS;
    if (isRepeated) return;

    setStatus(SENDING);
    try {
      const { delivered } = await sendReading(document);
      if (delivered) {
        lastSent.current = { document: document.documentId, at: Date.now() };
      }
      setStatus(delivered ? DELIVERED : NO_GUARD);
      playChime(delivered);
    } catch (cause) {
      setStatus({
        tone: "problem",
        title: "No pudimos avisar",
        detail: `${getErrorMessage(cause)} Acercate a la garita.`,
      });
      playChime(false);
    }
    await wait(RESULT_MS);
    setStatus(READY);
  }

  const { videoRef, camera, hasCamera, retry, showNextCamera, changeZoom } =
    useBarcodeCamera({ isActive: true, includeFront: true, onRead: handleRead });

  useEffect(() => {
    if (hasCamera) return;
    const timer = setTimeout(retry, CAMERA_RETRY_MS);
    return () => clearTimeout(timer);
  }, [hasCamera, retry]);

  const shown = hasCamera ? status : NO_CAMERA;
  // De frente, la persona se mueve como ante un espejo.
  const isMirrored =
    camera?.stream.getVideoTracks()[0].getSettings().facingMode === "user";

  return (
    <main
      className={`flex min-h-dvh flex-col items-center justify-between gap-6 p-6 text-white transition-colors ${tones[shown.tone]}`}
    >
      <div aria-live="assertive" className="max-w-3xl pt-4 text-center">
        <h1 className="text-balance text-4xl font-semibold tracking-[-0.03em] sm:text-6xl">
          {shown.title}
        </h1>
        <p className="mt-4 text-balance text-xl leading-8 sm:text-2xl">
          {shown.detail}
        </p>
      </div>

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`min-h-0 w-full max-w-3xl flex-1 rounded-[28px] bg-black object-contain ${isMirrored ? "-scale-x-100" : ""}`}
      />

      <details className="w-full max-w-3xl text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center justify-center text-white/80">
          {user?.name}. Ajustes del puesto
        </summary>
        <div className="mt-2 grid gap-2 rounded-[24px] bg-white p-4 text-[#1f1f24]">
          {camera?.zoom ? (
            <ZoomSlider zoom={camera.zoom} onChange={changeZoom} />
          ) : null}
          {camera && camera.cameraIds.length > 1 ? (
            <button
              type="button"
              onClick={showNextCamera}
              className="min-h-12 rounded-2xl border border-[#e4e4ea] px-4 font-medium"
            >
              Usar otra cámara
            </button>
          ) : null}
          <button
            type="button"
            onClick={logout}
            className="min-h-12 rounded-2xl border border-[#e4e4ea] px-4 font-medium text-red-700"
          >
            Cerrar sesión del puesto
          </button>
        </div>
      </details>
    </main>
  );
}
