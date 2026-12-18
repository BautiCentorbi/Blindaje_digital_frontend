"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  openCamera,
  rememberCamera,
  setZoom,
  stopCamera,
  type OpenCamera,
} from "@/lib/documents/camera";
import type { ScannedDocument } from "@/lib/documents/parse";
import { readBarcode, toCanvas } from "@/lib/documents/read";

const SCAN_INTERVAL_MS = 250;

type Options = {
  isActive: boolean;
  /** Ofrece también las cámaras frontales, para un dispositivo fijo. */
  includeFront?: boolean;
  /** Mientras no termina, no se lee otro documento. */
  onRead: (
    document: ScannedDocument,
    canvas: HTMLCanvasElement,
  ) => void | Promise<void>;
};

/** Mientras está activa busca un código de barras de DNI, sin tocar nada. */
export function useBarcodeCamera({ isActive, includeFront, onRead }: Options) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<OpenCamera | null>(null);
  const [hasCamera, setHasCamera] = useState(true);
  const [requestedCameraId, setRequestedCameraId] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  const onReadRef = useRef(onRead);
  useEffect(() => {
    onReadRef.current = onRead;
  });

  useEffect(() => {
    if (!isActive) return;
    let stopped = false;
    let stream: MediaStream | undefined;

    async function scan() {
      const opened = await openCamera(requestedCameraId, includeFront);
      stream = opened.stream;
      const video = videoRef.current;
      // Se cerró mientras el navegador pedía permiso.
      if (stopped || !video) return stopCamera(stream);
      video.srcObject = stream;
      setCamera(opened);

      while (!stopped) {
        await new Promise((resolve) => setTimeout(resolve, SCAN_INTERVAL_MS));
        if (stopped) return;
        if (!stream.active) throw new Error("Se desconectó la cámara");
        if (video.videoWidth === 0) continue;
        const canvas = toCanvas(video, video.videoWidth, video.videoHeight);
        const found = await readBarcode(canvas);
        if (stopped || !found) continue;
        navigator.vibrate?.(80);
        rememberCamera(opened.cameraId, includeFront);
        await onReadRef.current(found, canvas);
      }
    }

    scan().catch((cause) => {
      console.error(cause);
      if (!stopped) setHasCamera(false);
    });

    return () => {
      stopped = true;
      stopCamera(stream);
      setCamera(null);
    };
  }, [isActive, includeFront, requestedCameraId, attempt]);

  const retry = useCallback(() => {
    setHasCamera(true);
    setAttempt((current) => current + 1);
  }, []);

  const cameraPosition = camera
    ? camera.cameraIds.indexOf(camera.cameraId)
    : -1;

  function showNextCamera() {
    if (!camera) return;
    const next = (cameraPosition + 1) % camera.cameraIds.length;
    setRequestedCameraId(camera.cameraIds[next]);
  }

  function changeZoom(value: number) {
    if (!camera?.zoom) return;
    setZoom(camera.stream, value);
    setCamera({ ...camera, zoom: { ...camera.zoom, value } });
  }

  return {
    videoRef,
    camera,
    cameraPosition,
    hasCamera,
    retry,
    showNextCamera,
    changeZoom,
  };
}
