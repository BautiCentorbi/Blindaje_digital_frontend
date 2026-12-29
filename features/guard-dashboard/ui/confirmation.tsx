"use client";

import { useEffect, useState } from "react";
import { CircleCheck } from "lucide-react";

const CONFIRMATION_MS = 5_000;

/** Lo que se acaba de registrar, para decirlo en la misma sección por un momento. */
export function useConfirmation() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return [message, setMessage] as const;
}

export function Confirmation({ message }: { message: string | null }) {
  return (
    <div role="status">
      {message ? (
        <p className="mt-4 flex animate-enter items-center gap-2 rounded-control bg-ok-soft px-4 py-3 text-sm font-semibold text-ok-strong">
          <CircleCheck aria-hidden className="h-5 w-5 shrink-0" />
          <span className="min-w-0 wrap-anywhere">{message}</span>
        </p>
      ) : null}
    </div>
  );
}
