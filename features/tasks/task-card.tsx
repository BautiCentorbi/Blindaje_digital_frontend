"use client";

import { useId, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { CalendarClock, Check, CircleCheck, MapPin } from "lucide-react";
import { buttonClass } from "@/shared/ui/button-class";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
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
        "rounded-card bg-surface p-4 shadow-card sm:p-5",
        isOpen && task.priority === "HIGH" ? "ring-2 ring-inset ring-no-line" : "",
      ].join(" ")}
    >
      <PriorityBadge priority={task.priority} />
      <h3 className="mt-2 break-words text-xl font-semibold tracking-[-0.02em] text-ink">
        {task.title}
      </h3>
      {task.place || task.dueAt ? (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-base">
          {task.place ? (
            <span className="inline-flex min-w-0 items-center gap-1.5 wrap-anywhere text-body">
              <MapPin aria-hidden className="h-4 w-4 shrink-0" />
              {task.place}
            </span>
          ) : null}
          {task.dueAt ? (
            <span
              className={[
                "inline-flex items-center gap-1.5",
                isLate ? "font-semibold text-no" : "text-body",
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
        <p className="mt-1 whitespace-pre-line break-words text-base text-ink">
          {task.details}
        </p>
      ) : null}
      {task.note ? (
        <blockquote className="mt-3 whitespace-pre-line break-words rounded-control bg-subtle px-3 py-2 text-sm text-ink">
          <span className="block text-xs font-semibold text-muted">
            Novedad
          </span>
          {task.note}
        </blockquote>
      ) : null}
      <p className="mt-3 break-words text-sm text-muted">
        {isAdmin
          ? `Para ${task.assigneeName} (${roleName(task.assigneeRole)})`
          : `Te la pidió ${task.createdByName}`}
        , <time dateTime={task.createdAt}>{formatMoment(task.createdAt)}</time>
      </p>

      {task.result ? (
        <div className="mt-3 rounded-control bg-ok-soft px-3 py-2 text-sm text-ok-strong">
          <p className="whitespace-pre-line break-words">
            <CircleCheck aria-hidden className="mr-1.5 inline h-4 w-4 align-text-bottom" />
            <span className="font-medium">Cómo salió:</span> {task.result}
          </p>
          {task.doneAt ? (
            <p className="mt-1">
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
              className={labelClass}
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
              className={`${fieldClass} resize-none`}
            />
            {error ? (
              <p role="alert" className="text-sm font-semibold text-no">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isSaving || !result.trim()}
                className={buttonClass("success", "flex-1 sm:flex-none")}
              >
                {isSaving ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setIsFinishing(false)}
                disabled={isSaving}
                className={buttonClass("secondary", "flex-1 sm:flex-none")}
              >
                Volver
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsFinishing(true)}
            className={buttonClass("success", "mt-4 w-full sm:w-auto")}
          >
            <Check aria-hidden className="h-5 w-5" />
            Marcar como hecha
          </button>
        )
      ) : null}
    </article>
  );
}
