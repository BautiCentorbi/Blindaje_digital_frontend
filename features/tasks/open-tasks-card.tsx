"use client";

import Link from "next/link";
import { isOverdue } from "@/lib/api/tasks";
import { formatMoment } from "@/lib/visits";
import { PriorityBadge } from "./priority-badge";
import { useTasks } from "./use-tasks";

const MAX_SHOWN = 3;

/** En el panel de la guardia: lo que le falta hacer. */
export function OpenTasksCard() {
  const { open, isLoading, error } = useTasks({ withDone: false });

  return (
    <article className="rounded-[28px] border border-[#e7e7ee] bg-white p-6 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#6D28D9]">Tareas</p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#18181b]">
            Pendientes
          </h3>
        </div>
        <Link
          href="/guardia/tareas"
          className="inline-flex min-h-11 items-center text-sm font-medium text-[#6D28D9] transition hover:text-violet-800"
        >
          Ver todas
        </Link>
      </div>

      {open.length === 0 ? (
        <p className="mt-5 text-sm text-[#666670]">
          {error ??
            (isLoading ? "Cargando tareas..." : "No tenés tareas pendientes.")}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {open.slice(0, MAX_SHOWN).map((task) => (
            <li
              key={task.id}
              className="rounded-2xl border border-[#efeff4] bg-[#fafafe] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words text-sm font-medium text-[#1f1f24]">
                  {task.title}
                </p>
                <PriorityBadge priority={task.priority} />
              </div>
              {task.place || task.dueAt ? (
                <p
                  className={[
                    "mt-1 break-words text-sm",
                    isOverdue(task)
                      ? "font-semibold text-red-700"
                      : "text-[#666670]",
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
        <p className="mt-3 text-sm text-[#666670]">
          Y {open.length - MAX_SHOWN} más.
        </p>
      ) : null}
    </article>
  );
}
