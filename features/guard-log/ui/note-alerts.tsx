"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LogEntry } from "@/lib/api/log";
import { connectRealtime } from "@/lib/api/realtime";
import { useAuth } from "@/lib/auth/auth-context";
import { playNotice, prepareChime } from "@/lib/chime";

/** Si se juntan muchas, alcanza con las últimas: el resto está en la bitácora. */
const MAX_SHOWN = 3;

/**
 * Avisa a la administración, en cualquier pantalla, cuando el personal escribe una novedad.
 * Con la app cerrada solo llegan las importantes, como notificación del teléfono.
 */
export function NoteAlerts() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin_global";
  const myName = user?.name;
  const [notes, setNotes] = useState<LogEntry[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    window.addEventListener("pointerdown", prepareChime, { once: true });
    const disconnect = connectRealtime({
      // Lo que se pierda sin conexión queda en la bitácora.
      onReady: () => {},
      onDisconnect: () => {},
      onLog: (entry) => {
        // Las propias no hace falta avisarlas.
        if (entry.type !== "GUARD_NOTE" || entry.actorName === myName) return;
        playNotice(entry.important);
        setNotes((current) =>
          current.some(({ id }) => id === entry.id)
            ? current
            : [entry, ...current].slice(0, MAX_SHOWN),
        );
      },
    });
    return () => {
      window.removeEventListener("pointerdown", prepareChime);
      disconnect();
    };
  }, [isAdmin, myName]);

  const dismiss = (id: number) =>
    setNotes((current) => current.filter((note) => note.id !== id));

  if (notes.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] mx-auto flex w-full max-w-lg flex-col gap-2 p-4 sm:left-auto sm:right-0 sm:mx-0"
    >
      {notes.map((note) => (
        <div
          key={note.id}
          role="status"
          className={[
            "pointer-events-auto rounded-[24px] border-2 bg-white p-4 shadow-lg",
            note.important ? "border-red-600" : "border-[#e4e4ea]",
          ].join(" ")}
        >
          <p
            className={[
              "text-base font-semibold",
              note.important ? "text-red-800" : "text-[#18181b]",
            ].join(" ")}
          >
            {note.important ? "Novedad importante" : "Novedad"}
          </p>
          <p className="mt-1 line-clamp-4 whitespace-pre-line break-words text-base text-[#1f1f24]">
            {note.note}
          </p>
          {note.actorName ? (
            <p className="mt-1 break-words text-sm text-[#4f4f59]">
              Escribió: {note.actorName}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/administracion/bitacora"
              onClick={() => dismiss(note.id)}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700"
            >
              Ver en la bitácora
            </Link>
            <button
              type="button"
              onClick={() => dismiss(note.id)}
              className="min-h-11 flex-1 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
            >
              Entendido
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
