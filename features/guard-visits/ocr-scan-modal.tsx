"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, Loader2, ScanText, Upload, X } from "lucide-react";
import { scanDocument, type OcrResult } from "@/lib/api/ocr";

export type OcrDniResult = {
  firstName: string;
  lastName: string;
  documentId: string;
};

type Phase = "camera" | "scanning" | "result" | "error";

type OcrScanModalProps = {
  open: boolean;
  onClose: () => void;
  onUseData: (data: OcrDniResult) => void;
};

const PHASE_SUBTITLE: Record<Phase, string> = {
  camera: "Posicioná el DNI frente a la cámara y capturá, o subí una imagen.",
  scanning: "Procesando imagen con OCR...",
  result: "Documento reconocido. Revisá los datos antes de usar.",
  error: "Ocurrió un problema con el escáner.",
};

export function OcrScanModal({ open, onClose, onUseData }: OcrScanModalProps) {
  const [phase, setPhase] = useState<Phase>("camera");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [result, setResult] = useState<OcrResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleClose() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setPhase("camera");
    setCapturedImage(null);
    setResult(null);
    setErrorMsg(null);
    onClose();
  }

  // Start camera whenever modal is open and we're in the camera phase
  useEffect(() => {
    if (!open || phase !== "camera") return;

    let localStream: MediaStream;

    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((stream) => {
        localStream = stream;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setErrorMsg("No se pudo acceder a la cámara. Verificá los permisos.");
        setPhase("error");
      });

    return () => {
      localStream?.getTracks().forEach((t) => t.stop());
      if (streamRef.current === localStream) streamRef.current = null;
    };
  }, [open, phase]);

  async function handleCapture() {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")?.drawImage(video, 0, 0);

    setCapturedImage(canvas.toDataURL("image/png"));
    setPhase("scanning");

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setErrorMsg("Error al capturar la imagen.");
        setPhase("error");
        return;
      }

      await sendToOcr(blob);
    }, "image/png");
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so the same file can be selected again if needed
    e.target.value = "";

    const objectUrl = URL.createObjectURL(file);
    setCapturedImage(objectUrl);
    setPhase("scanning");

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    await sendToOcr(file);
  }

  async function sendToOcr(blob: Blob) {
    try {
      const sessionRaw = localStorage.getItem("blindaje-digital-session");
      const propertyId =
        (sessionRaw ? JSON.parse(sessionRaw)?.propertyId : null) ?? "default";

      const data = await scanDocument(blob, propertyId);
      setResult(data);
      setPhase("result");
    } catch {
      setErrorMsg(
        "El servidor OCR no pudo procesar la imagen. Intentá de nuevo.",
      );
      setPhase("error");
    }
  }

  function handleUse() {
    if (!result) return;
    onUseData({
      firstName: result.nombre ?? "",
      lastName: result.apellido ?? "",
      documentId: result.dni ?? "",
    });
    handleClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#18181b]/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-[28px] border border-[#e7e7ee] bg-white p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.32)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#6D28D9]">OCR DNI</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
              Escaner de documento
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#666670]">
              {PHASE_SUBTITLE[phase]}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#e4e4ea] bg-white text-[#4f4f59]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
        />

        <div className="mt-6 rounded-[24px] border border-[#e7e7ee] bg-[#fafafe] p-4">
          {phase === "camera" && (
            <div className="flex flex-col gap-3">
              <div className="relative overflow-hidden rounded-[20px] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full rounded-[20px]"
                  style={{ minHeight: 240 }}
                />
                {/* Framing guide overlay */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-32 w-56 rounded-lg border-2 border-white/60" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#e4e4ea] bg-white px-4 py-2.5 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
              >
                <Upload className="h-4 w-4" />
                Subir imagen
              </button>
            </div>
          )}

          {phase === "scanning" && (
            <div className="flex flex-col items-center gap-4 py-10">
              {capturedImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={capturedImage}
                  alt="Imagen capturada"
                  className="max-h-48 rounded-xl object-contain shadow"
                />
              )}
              <div className="flex items-center gap-2 text-[#6D28D9]">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm font-medium">
                  Analizando documento...
                </span>
              </div>
            </div>
          )}

          {phase === "result" && result && (
            <div className="grid gap-4 md:grid-cols-[1.15fr_0.85fr]">
              <div className="overflow-hidden rounded-[20px] border border-[#d7d7e2] bg-white shadow-sm">
                {capturedImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={capturedImage}
                    alt="Documento capturado"
                    className="w-full object-contain"
                  />
                )}
              </div>

              <div className="rounded-[20px] border border-[#e7e7ee] bg-white p-4">
                <p className="text-sm font-medium text-[#1f1f24]">
                  Datos reconocidos
                </p>
                <div className="mt-4 space-y-3">
                  <InfoRow
                    label="Nombre"
                    value={result.nombre ?? "No detectado"}
                    missing={!result.nombre}
                  />
                  <InfoRow
                    label="Apellido"
                    value={result.apellido ?? "No detectado"}
                    missing={!result.apellido}
                  />
                  <InfoRow
                    label="DNI"
                    value={result.dni ?? "No detectado"}
                    missing={!result.dni}
                  />
                </div>
              </div>
            </div>
          )}

          {phase === "error" && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <AlertCircle className="h-10 w-10 text-red-400" />
              <p className="text-sm text-[#666670]">{errorMsg}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPhase("camera")}
                  className="rounded-2xl border border-[#e4e4ea] px-4 py-2 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
                >
                  Intentar de nuevo
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#e4e4ea] px-4 py-2 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
                >
                  <Upload className="h-4 w-4" />
                  Subir imagen
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-2xl border border-[#e4e4ea] bg-white px-4 py-3 text-sm font-medium text-[#4f4f59]"
          >
            Cerrar
          </button>

          {phase === "camera" && (
            <button
              type="button"
              onClick={handleCapture}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#6D28D9] px-4 py-3 text-sm font-medium text-white transition hover:bg-violet-700"
            >
              <Camera className="h-4 w-4" />
              Capturar
            </button>
          )}

          {phase === "result" && (
            <button
              type="button"
              onClick={handleUse}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#6D28D9] px-4 py-3 text-sm font-medium text-white transition hover:bg-violet-700"
            >
              <ScanText className="h-4 w-4" />
              Usar datos OCR
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  label,
  value,
  missing,
}: {
  label: string;
  value: string;
  missing?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#efeff4] bg-[#fafafe] p-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8b8b97]">
        {label}
      </p>
      <p
        className={[
          "mt-1 text-sm font-medium",
          missing ? "italic text-[#9b9ba5]" : "text-[#1f1f24]",
        ].join(" ")}
      >
        {value}
      </p>
    </div>
  );
}
