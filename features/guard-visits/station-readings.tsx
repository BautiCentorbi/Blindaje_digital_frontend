"use client";

import { useEffect, useRef, useState } from "react";
import { connectRealtime } from "@/lib/api/realtime";
import type { StationReading } from "@/lib/api/station";
import { useAuth } from "@/lib/auth/auth-context";
import { playDoorbell } from "@/lib/chime";
import { BellRing } from "lucide-react";
import { useNow } from "@/shared/hooks/use-now";
import { buttonClass } from "@/shared/ui/button-class";
import { AccessFlow } from "./access-flow";

/** Pasado este tiempo, quien estaba en la entrada ya se fue o lo atendieron de otra forma. */
const EXPIRY_MS = 5 * 60_000;

/** Con otra ventana abierta, o escribiendo, abrir una nueva haría perder lo que se está haciendo. */
const isBusy = () =>
  document.querySelector("dialog[open]") !== null ||
  document.activeElement?.matches("input, textarea, select") === true;

const getName = ({ firstName, lastName }: StationReading) =>
  `${firstName} ${lastName}`.trim();

/** Cuando alguien acerca su DNI al puesto de la entrada, abre el ingreso en la pantalla del guardia. */
export function StationReadings() {
  const { user } = useAuth();
  return user?.role === "guard" ? <Readings /> : null;
}

function Readings() {
  const [waiting, setWaiting] = useState<StationReading[]>([]);
  const [current, setCurrent] = useState<StationReading | null>(null);
  const now = useNow(30_000, waiting.length > 0);

  const dismiss = (id: string) =>
    setWaiting((list) => list.filter((reading) => reading.id !== id));

  useEffect(
    () =>
      connectRealtime({
        onReading: (reading) => {
          playDoorbell();
          if (!isBusy()) return setCurrent(reading);
          setWaiting((list) => [
            ...list.filter(({ document }) => document !== reading.document),
            reading,
          ]);
        },
        onReady: () => {},
        onDisconnect: () => {},
      }),
    [],
  );

  // La lectura más nueva va primero: es quien está en la puerta ahora.
  const visible = waiting
    .filter(({ readAt }) => now - new Date(readAt).getTime() < EXPIRY_MS)
    .reverse();
  const listRef = useRef<HTMLDivElement>(null);
  const newestId = visible[0]?.id;

  // Si se habían recorrido los demás avisos, vuelve a mostrar el de la puerta.
  useEffect(() => {
    if (newestId) listRef.current?.scrollIntoView({ block: "start" });
  }, [newestId]);

  return (
    <>
      <div
        ref={listRef}
        aria-live="assertive"
        className="flex w-full scroll-mt-4 max-w-lg shrink-0 flex-col gap-2 self-center"
      >
        {visible.map((reading) => (
          <div
            key={reading.id}
            className="pointer-events-auto animate-enter rounded-card border-2 border-brand bg-surface p-4 shadow-raised"
          >
            <p className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em] text-brand-strong">
              <BellRing aria-hidden className="h-5 w-5 shrink-0" />
              Hay alguien en la entrada
            </p>
            <p className="mt-1 break-words text-base text-ink">
              {getName(reading) || `DNI ${reading.document}`}, en{" "}
              {reading.station}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCurrent(reading);
                  dismiss(reading.id);
                }}
                className={buttonClass("highlight", "flex-auto")}
              >
                Atender
              </button>
              <button
                type="button"
                onClick={() => dismiss(reading.id)}
                className={buttonClass("secondary", "flex-auto")}
              >
                Descartar
              </button>
            </div>
          </div>
        ))}
      </div>

      {current ? (
        <AccessFlow
          key={current.id}
          arrival={{
            stationId: current.stationId,
            station: current.station,
            document: {
              documentId: current.document,
              firstName: current.firstName,
              lastName: current.lastName,
            },
          }}
          onClose={() => setCurrent(null)}
        />
      ) : null}
    </>
  );
}
