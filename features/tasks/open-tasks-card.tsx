"use client";

import { ClipboardCheck } from "lucide-react";
import { isOverdue } from "@/lib/api/tasks";
import { formatMoment } from "@/lib/visits";
import { useFreshIds } from "@/shared/hooks/use-fresh-ids";
import { EmptyState } from "@/shared/ui/empty-state";
import { PanelCard } from "@/shared/ui/panel-card";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { PriorityBadge } from "./priority-badge";
import { useTasks } from "./use-tasks";

const MAX_SHOWN = 3;

/** En el panel de la guardia: lo que le falta hacer. */
export function OpenTasksCard() {
  const { open, isLoading, error } = useTasks({ withDone: false });
  const freshIds = useFreshIds(
    open.map(({ id }) => id),
    !isLoading,
  );

  return (
    <PanelCard
      title="Tareas pendientes"
      description="Lo que te asignó la administración."
      icon={ClipboardCheck}
      count={open.length}
      link={{ href: "/guardia/tareas", label: "Ver todas" }}
    >
      {open.length === 0 ? (
        isLoading && !error ? (
          <SkeletonRows label="Cargando tareas..." />
        ) : (
          <EmptyState
            icon={ClipboardCheck}
            title={error ?? "No tenés tareas pendientes."}
          >
            {error ? null : "Cuando la administración te pida algo, aparece acá."}
          </EmptyState>
        )
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {open.slice(0, MAX_SHOWN).map((task) => (
            <li
              key={task.id}
              className={`py-3 ${freshIds.has(task.id) ? "animate-new" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <p className="min-w-0 break-words text-base font-semibold text-ink">
                  {task.title}
                </p>
                <PriorityBadge priority={task.priority} />
              </div>
              {task.place || task.dueAt ? (
                <p
                  className={[
                    "mt-0.5 break-words text-sm",
                    isOverdue(task) ? "font-semibold text-no" : "text-muted",
                  ].join(" ")}
                >
                  {[
                    task.place,
                    task.dueAt &&
                      `${isOverdue(task) ? "Vencida:" : "Para"} ${formatMoment(task.dueAt)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {open.length > MAX_SHOWN ? (
        <p className="mt-2 text-sm text-muted">
          Y {open.length - MAX_SHOWN} más.
        </p>
      ) : null}
    </PanelCard>
  );
}
