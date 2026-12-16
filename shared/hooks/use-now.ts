"use client";

import { useEffect, useState } from "react";

/** Hora actual que se refresca sola mientras esté activo. */
export function useNow(intervalMs: number, enabled = true) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;
    const intervalId = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(intervalId);
  }, [intervalMs, enabled]);

  return now;
}
