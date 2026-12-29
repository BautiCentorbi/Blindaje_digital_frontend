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
 * cada tarea que se termina. A guardias y supervisores: cada tarea que les asignan y cada aviso
 * que la administración les dirige. Con la app cerrada llegan como notificación del teléfono las
 * tareas y las novedades importantes.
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
        if (entry.type !== "GUARD_NOTE" || entry.actorName === myName) return;
        // Importante y de la administración: es un aviso para la puerta.
        const isForGate = entry.important && entry.actorRole === "ADMIN";
        if (!isAdmin && !isForGate) return;
        show({
          key: `note-${entry.id}`,
          heading: isForGate
            ? isAdmin
              ? "Aviso a los guardias"
              : "Aviso de la administración"
            : entry.important
              ? "Novedad importante"
              : "Novedad",
          text: entry.note ?? "",
          byline: entry.actorName && `Escribió: ${entry.actorName}`,
          href: isAdmin ? "/administracion/bitacora" : "/guardia/bitacora",
          linkLabel: "Ver en la bitácora",
          isUrgent: isForGate ? isGateStaff : entry.important,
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
    <div
      aria-live="polite"
      className="flex w-full max-w-lg shrink-0 flex-col gap-2 self-center sm:self-end"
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
              className={buttonClass("highlight", "flex-auto")}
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
