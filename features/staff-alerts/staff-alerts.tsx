"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { connectRealtime } from "@/lib/api/realtime";
import { useAuth } from "@/lib/auth/auth-context";
import { playNotice, prepareChime } from "@/lib/chime";
import { buttonClass } from "@/shared/ui/button-class";

/** Si se juntan muchos, alcanza con los últimos: el resto está en su sección. */
const MAX_SHOWN = 3;

type Alert = {
  key: string;
  heading: string;
  text: string;
  byline: string | null;
  href: string;
  linkLabel: string;
  isUrgent: boolean;
};

/**
 * Avisos en cualquier pantalla, con un sonido. A la administración: cada novedad del personal y
 * cada tarea que se termina. A guardias y supervisores: cada tarea que les asignan. Con la app
 * cerrada llegan como notificación del teléfono las tareas y las novedades importantes.
 */
export function StaffAlerts() {
  const { user } = useAuth();
  const role = user?.role;
  const isAdmin = role === "admin_global";
  const isGateStaff = role === "guard" || role === "admin_local";
  const myId = user?.id;
  const myName = user?.name;
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    if (!isAdmin && !isGateStaff) return;

    function show(alert: Alert) {
      playNotice(alert.isUrgent);
      setAlerts((current) =>
        current.some(({ key }) => key === alert.key)
          ? current
          : [alert, ...current].slice(0, MAX_SHOWN),
      );
    }

    window.addEventListener("pointerdown", prepareChime, { once: true });
    const disconnect = connectRealtime({
      onLog: (entry) => {
        // Las propias no hace falta avisarlas.
        if (
          !isAdmin ||
          entry.type !== "GUARD_NOTE" ||
          entry.actorName === myName
        ) {
          return;
        }
        show({
          key: `note-${entry.id}`,
          heading: entry.important ? "Novedad importante" : "Novedad",
          text: entry.note ?? "",
          byline: entry.actorName && `Escribió: ${entry.actorName}`,
          href: "/administracion/bitacora",
          linkLabel: "Ver en la bitácora",
          isUrgent: entry.important,
        });
      },
      onTask: (task) => {
        if (isAdmin && task.status === "DONE") {
          show({
            key: `task-done-${task.id}`,
            heading: "Tarea hecha",
            text: task.title,
            byline: `${task.assigneeName}: ${task.result ?? ""}`,
            href: "/administracion/tareas",
            linkLabel: "Ver tareas",
            isUrgent: false,
          });
        }
        if (
          isGateStaff &&
          task.status === "OPEN" &&
          String(task.assigneeId) === myId
        ) {
          show({
            key: `task-${task.id}`,
            heading: task.priority === "HIGH" ? "Tarea urgente" : "Tarea nueva",
            text: task.place ? `${task.title} · ${task.place}` : task.title,
            byline: `Te la pidió ${task.createdByName}`,
            href: "/guardia/tareas",
            linkLabel: "Ver tareas",
            isUrgent: task.priority === "HIGH",
          });
        }
      },
      // Lo que se pierda sin conexión queda en la bitácora y en Tareas.
      onReady: () => {},
      onDisconnect: () => {},
    });
    return () => {
      window.removeEventListener("pointerdown", prepareChime);
      disconnect();
    };
  }, [isAdmin, isGateStaff, myId, myName]);

  const dismiss = (key: string) =>
    setAlerts((current) => current.filter((alert) => alert.key !== key));

  if (alerts.length === 0) return null;

  return (
    // En el teléfono quedan arriba de la barra de acciones, para no taparla.
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] mx-auto flex w-full max-w-lg flex-col gap-2 p-4 sm:left-auto sm:right-0 sm:mx-0 max-md:[body:has([data-thumb-bar])_&]:bottom-[calc(5.25rem+env(safe-area-inset-bottom))] max-md:max-h-[calc(100dvh-6rem)] max-md:overflow-y-auto"
    >
      {alerts.map((alert) => (
        <div
          key={alert.key}
          role="status"
          className={[
            "pointer-events-auto animate-enter rounded-card border-2 bg-surface p-4 shadow-raised",
            alert.isUrgent ? "border-wait" : "border-line",
          ].join(" ")}
        >
          <p
            className={[
              "text-base font-semibold",
              alert.isUrgent ? "text-wait" : "text-ink",
            ].join(" ")}
          >
            {alert.heading}
          </p>
          <p className="mt-1 line-clamp-4 whitespace-pre-line break-words text-base text-ink">
            {alert.text}
          </p>
          {alert.byline ? (
            <p className="mt-1 line-clamp-3 break-words text-sm text-body">
              {alert.byline}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={alert.href}
              onClick={() => dismiss(alert.key)}
              className={buttonClass("primary", "flex-auto")}
            >
              {alert.linkLabel}
            </Link>
            <button
              type="button"
              onClick={() => dismiss(alert.key)}
              className={buttonClass("secondary", "flex-auto")}
            >
              Entendido
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
