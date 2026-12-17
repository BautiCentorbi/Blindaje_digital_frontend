"use client";

import { useEffect } from "react";

/** Evita que la pantalla se apague. El navegador lo suelta al ocultar la página: se pide de nuevo al volver. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let stopped = false;

    async function request() {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock?.request("screen");
        if (stopped) await lock?.release();
      } catch (cause) {
        // Por ejemplo, con poca batería: el puesto sigue leyendo igual.
        console.warn(cause);
      }
    }

    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release().catch(console.warn);
    };
  }, []);
}
