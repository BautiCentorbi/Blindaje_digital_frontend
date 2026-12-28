"use client";

import { useId, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { CalendarClock, MapPin } from "lucide-react";
import { completeTask, isOverdue, roleName, type Task } from "@/lib/api/tasks";
import { PriorityBadge } from "./priority-badge";
import { formatMoment } from "@/lib/visits";

type TaskCardProps = {
  task: Task;
  /** La administración ve a quién se la asignó; el personal, quién se la pidió. */
  isAdmin: boolean;
  onSaved: (task: Task) => void;
};

export function TaskCard({ task, isAdmin, onSaved }: TaskCardProps) {
  const fieldId = useId();
  const [isFinishing, setIsFinishing] = useState(false);
  const [result, setResult] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOpen = task.status === "OPEN";
  const isLate = isOverdue(task);

  async function handleFinish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !result.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      onSaved(await completeTask(task.id, result));
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article
      className={[
        "rounded-[24px] border bg-white p-5",
        isOpen && task.priority === "HIGH"
          ? "border-red-300"
          : "border-[#e7e7ee]",
      ].join(" ")}
    >
      <PriorityBadge priority={task.priority} />
      <h3 className="mt-2 break-words text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
        {task.title}
      </h3>
      {task.place || task.dueAt ? (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {task.place ? (
            <span className="inline-flex min-w-0 items-center gap-1.5 break-words text-[#4f4f59]">
              <MapPin aria-hidden className="h-4 w-4 shrink-0" />
              {task.place}
            </span>
          ) : null}
          {task.dueAt ? (
            <span
              className={[
                "inline-flex items-center gap-1.5",
                isLate ? "font-semibold text-red-700" : "text-[#4f4f59]",
              ].join(" ")}
            >
              <CalendarClock aria-hidden className="h-4 w-4 shrink-0" />
              <span>
                {isLate ? "Vencida:" : "Para"}{" "}
                <time dateTime={task.dueAt}>{formatMoment(task.dueAt)}</time>
              </span>
            </span>
          ) : null}
        </div>
      ) : null}
      {task.details ? (
        <p className="mt-1 whitespace-pre-line break-words text-base text-[#1f1f24]">
          {task.details}
        </p>
      ) : null}
      {task.note ? (
        <blockquote className="mt-3 whitespace-pre-line break-words rounded-xl bg-[#f3f3f7] px-3 py-2 text-sm text-[#1f1f24]">
          <span className="block text-xs font-medium text-[#4f4f59]">
            Novedad
          </span>
          {task.note}
        </blockquote>
      ) : null}
      <p className="mt-3 break-words text-sm text-[#666670]">
        {isAdmin
          ? `Para ${task.assigneeName} (${roleName(task.assigneeRole)})`
          : `Te la pidió ${task.createdByName}`}
        , <time dateTime={task.createdAt}>{formatMoment(task.createdAt)}</time>
      </p>

      {task.result ? (
        <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <p className="whitespace-pre-line break-words">
            <span className="font-medium">Cómo salió:</span> {task.result}
          </p>
          {task.doneAt ? (
            <p className="mt-1 text-emerald-800">
              Hecha por {task.assigneeName},{" "}
              <time dateTime={task.doneAt}>{formatMoment(task.doneAt)}</time>
            </p>
          ) : null}
        </div>
      ) : null}

      {isOpen && !isAdmin ? (
        isFinishing ? (
          <form onSubmit={handleFinish} className="mt-4 space-y-3">
            <label
              htmlFor={fieldId}
              className="block text-sm font-medium text-[#2f2f37]"
            >
              ¿Cómo te fue?
            </label>
            <textarea
              id={fieldId}
              value={result}
              onChange={(event) => setResult(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Por ejemplo: hablé con el titular y bajaron la música"
              className="w-full resize-none rounded-2xl border border-[#dddde6] bg-white px-4 py-3 text-base text-[#1f1f24] outline-none placeholder:text-[#767680] focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
            />
            {error ? (
              <p role="alert" className="text-sm font-medium text-red-700">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isSaving || !result.trim()}
                className="min-h-12 flex-1 rounded-2xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-60 sm:flex-none"
              >
                {isSaving ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setIsFinishing(false)}
                disabled={isSaving}
                className="min-h-12 flex-1 rounded-2xl border border-[#e4e4ea] bg-white px-5 text-sm font-medium text-[#4f4f59] disabled:opacity-60 sm:flex-none"
              >
                Volver
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsFinishing(true)}
            className="mt-4 min-h-12 w-full rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 sm:w-auto"
          >
            Marcar como hecha
          </button>
        )
      ) : null}
    </article>
  );
}
