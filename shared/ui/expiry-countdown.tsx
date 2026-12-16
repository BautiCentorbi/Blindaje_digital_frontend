"use client";

import { useNow } from "@/shared/hooks/use-now";

/** Tiempo que le queda a la residencia para responder. */
export function ExpiryCountdown({ expiresAt }: { expiresAt: string }) {
  const now = useNow(1_000);
  const seconds = Math.ceil((new Date(expiresAt).getTime() - now) / 1_000);

  if (seconds <= 0) return <>Plazo vencido</>;

  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return (
    <span aria-live="off" className="tabular-nums">
      Vence en {minutes}:{rest}
    </span>
  );
}
