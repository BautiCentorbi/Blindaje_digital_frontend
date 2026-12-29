"use client";

import { buttonClass } from "@/shared/ui/button-class";
import { useEffect, useState } from "react";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { disablePush, enablePush, syncPush, type PushState } from "@/lib/push";

const ACTIVATION_ERROR =
  "No se pudieron activar los avisos en este dispositivo. Probá de nuevo.";

const residentMessages: Record<PushState, string> = {
  on: "Este dispositivo avisa cuando alguien quiere entrar o hay un comunicado, aunque la app esté cerrada.",
  off: "Enterate cuando alguien quiere entrar o hay un comunicado, aunque tengas la app cerrada. Si nadie responde en 15 minutos, el pedido vence.",
  denied:
    "Los avisos están bloqueados. Permitilos para este sitio desde la configuración del navegador y volvé a entrar.",
  install:
    "Para recibir avisos en iPhone, tocá Compartir y después “Agregar a inicio”. Abrí la app desde ese ícono y activalos.",
  unavailable:
    "Este navegador no puede recibir avisos. Mantené la app abierta para ver los pedidos.",
};

/** La administración solo recibe en el teléfono las novedades importantes. */
export const adminPushMessages: Record<PushState, string> = {
  ...residentMessages,
  on: "Este dispositivo avisa cuando el personal anota una novedad importante o termina una tarea que asignaste, aunque la app esté cerrada.",
  off: "Enterate cuando el personal anota una novedad importante o termina una tarea que asignaste, aunque tengas la app cerrada. Las demás novedades suenan solo con la app abierta.",
  unavailable:
    "Este navegador no puede recibir avisos. Las novedades se ven en la bitácora.",
};

/** Guardias y supervisores reciben en el teléfono sus tareas y los avisos de la administración. */
export const staffPushMessages: Record<PushState, string> = {
  ...residentMessages,
  on: "Este dispositivo avisa cuando te asignan una tarea o la administración les avisa algo a los guardias, aunque la app esté cerrada.",
  off: "Enterate cuando te asignan una tarea o la administración les avisa algo a los guardias, aunque tengas la app cerrada.",
  unavailable:
    "Este navegador no puede recibir avisos. Las tareas se ven en esta sección.",
};

type NotificationsCardProps = {
  /** Donde solo interesa avisar que falta activarlos. */
  hideWhenOn?: boolean;
  /** Donde la pantalla ya tiene su acción principal, no compite con ella. */
  isSecondary?: boolean;
  messages?: Record<PushState, string>;
};

export function NotificationsCard({
  hideWhenOn,
  isSecondary,
  messages = residentMessages,
}: NotificationsCardProps) {
  const [state, setState] = useState<PushState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let active = true;
    syncPush()
      .then((next) => {
        if (active) setState(next);
      })
      // Si no se pudo renovar, ofrece activarlos otra vez.
      .catch(() => {
        if (active) setState("off");
      });
    return () => {
      active = false;
    };
  }, []);

  async function run(action: () => Promise<PushState>) {
    setIsBusy(true);
    setError(null);
    try {
      setState(await action());
    } catch (cause) {
      setError(
        cause instanceof ApiError ? getErrorMessage(cause) : ACTIVATION_ERROR,
      );
    } finally {
      setIsBusy(false);
    }
  }

  if (!state || (hideWhenOn && state === "on")) return null;

  return (
    <div className="rounded-card bg-surface p-4 shadow-card sm:p-5">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">
        Avisos en este dispositivo
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted">{messages[state]}</p>

      {error ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-no">
          {error}
        </p>
      ) : null}

      {state === "off" ? (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => run(enablePush)}
          className={buttonClass(
            isSecondary ? "secondary" : "primary",
            "mt-4 w-full sm:w-auto",
          )}
        >
          {isBusy ? "Activando..." : "Activar avisos"}
        </button>
      ) : null}

      {state === "on" ? (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => run(disablePush)}
          className="mt-2 min-h-11 text-sm font-semibold text-body underline disabled:opacity-60"
        >
          Desactivar
        </button>
      ) : null}
    </div>
  );
}
