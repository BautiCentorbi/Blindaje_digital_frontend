"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import { requestLicense } from "@/lib/api/station";

/** Cuenta regresiva del puesto, más el envío de la foto. */
const TIMEOUT_MS = 25_000;

type State = { isWaiting: boolean; error: string | null };
const IDLE: State = { isWaiting: false, error: null };

/** Pide la foto del carnet al puesto de la entrada y la espera. */
export function useStationLicense(
  stationId: number | undefined,
  /** Pedirla sola al empezar. */
  isAutomatic: boolean,
  onPhoto: (photo: string) => void,
) {
  const [state, setState] = useState<State>(IDLE);
  const pending = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const hasAsked = useRef(!isAutomatic);

  const onPhotoRef = useRef(onPhoto);
  useEffect(() => {
    onPhotoRef.current = onPhoto;
  });

  const ask = useCallback(async () => {
    if (stationId === undefined) return;
    window.clearTimeout(timer.current);
    setState({ isWaiting: true, error: null });
    try {
      pending.current = (await requestLicense(stationId)).requestId;
      timer.current = window.setTimeout(() => {
        pending.current = null;
        setState({
          isWaiting: false,
          error: "No llegó la foto del puesto. Pedila de nuevo.",
        });
      }, TIMEOUT_MS);
    } catch (cause) {
      setState({ isWaiting: false, error: getErrorMessage(cause) });
    }
  }, [stationId]);

  useEffect(() => {
    if (stationId === undefined) return;
    const disconnect = connectRealtime({
      onLicense: ({ requestId, photo }) => {
        if (requestId !== pending.current) return;
        pending.current = null;
        window.clearTimeout(timer.current);
        setState(IDLE);
        onPhotoRef.current(photo);
      },
      // Recién conectado se puede recibir la respuesta.
      onReady: () => {
        if (hasAsked.current) return;
        hasAsked.current = true;
        ask();
      },
      onDisconnect: () => {},
    });
    return () => {
      disconnect();
      window.clearTimeout(timer.current);
    };
  }, [stationId, ask]);

  return { ...state, ask };
}
