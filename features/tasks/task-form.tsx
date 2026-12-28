"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  createTask,
  fetchAssignees,
  priorityLabels,
  roleName,
  type Assignee,
  type Task,
  type TaskPriority,
} from "@/lib/api/tasks";

/** Fecha local de hoy, como la espera un campo de fecha. */
const today = () => new Date().toLocaleDateString("en-CA");

/** Con hora y sin día, es hoy; con día y sin hora, el final de ese día. */
function toDueAt(date: string, time: string) {
  if (!date && !time) return null;
  return new Date(`${date || today()}T${time || "23:59"}`).toISOString();
}

const FIELD =
  "w-full rounded-2xl border border-[#dddde6] bg-white px-4 py-3 text-base text-[#1f1f24] outline-none placeholder:text-[#767680] focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:bg-[#f7f7fa]";

type TaskFormProps = {
  onSaved: (task: Task) => void;
  /** Novedad de la que sale, si sale de una. */
  note?: { id: number; text: string };
};

/** Le asigna una tarea a un guardia o a un supervisor. */
export function TaskForm({ onSaved, note }: TaskFormProps) {
  const formId = useId();
  /** El mismo hasta que se guarda o cambia algo: reintentar no la asigna dos veces. */
  const requestId = useRef<string | null>(null);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [assigneeId, setAssigneeId] = useState("");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [place, setPlace] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAssignees()
      .then((list) => {
        if (active) setAssignees(list);
      })
      .catch((cause) => {
        if (active) setError(getErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, []);

  /** Cualquier cambio es otra tarea. */
  function change(setter: (value: string) => void) {
    return (event: { target: { value: string } }) => {
      requestId.current = null;
      setter(event.target.value);
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !assigneeId || !title.trim()) return;
    setIsSaving(true);
    setSavedFor(null);
    setError(null);
    requestId.current ??= crypto.randomUUID();
    try {
      const task = await createTask({
        requestId: requestId.current,
        assigneeId: Number(assigneeId),
        title,
        details: details.trim() || null,
        priority,
        place: place.trim() || null,
        dueAt: toDueAt(dueDate, dueTime),
        noteId: note?.id ?? null,
      });
      requestId.current = null;
      setAssigneeId("");
      setTitle("");
      setDetails("");
      setPriority("MEDIUM");
      setPlace("");
      setDueDate("");
      setDueTime("");
      setSavedFor(task.assigneeName);
      onSaved(task);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {note ? (
        <blockquote className="whitespace-pre-line break-words rounded-2xl bg-[#f3f3f7] px-4 py-3 text-sm text-[#1f1f24]">
          <span className="block text-xs font-medium text-[#4f4f59]">
            Novedad
          </span>
          {note.text}
        </blockquote>
      ) : null}
      <div className="space-y-2">
        <label
          htmlFor={`${formId}-to`}
          className="block text-sm font-medium text-[#2f2f37]"
        >
          Para
        </label>
        <select
          id={`${formId}-to`}
          value={assigneeId}
          onChange={change(setAssigneeId)}
          disabled={isSaving}
          className={FIELD}
        >
          <option value="">Elegí a quién</option>
          {assignees.map(({ id, fullName, role }) => (
            <option key={id} value={id}>
              {fullName} ({roleName(role)})
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <label
          htmlFor={`${formId}-title`}
          className="block text-sm font-medium text-[#2f2f37]"
        >
          Qué hay que hacer
        </label>
        <input
          id={`${formId}-title`}
          value={title}
          onChange={change(setTitle)}
          disabled={isSaving}
          maxLength={120}
          placeholder="Por ejemplo: pasar por la residencia 14 por los ruidos"
          className={FIELD}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor={`${formId}-priority`}
            className="block text-sm font-medium text-[#2f2f37]"
          >
            Prioridad
          </label>
          <select
            id={`${formId}-priority`}
            value={priority}
            onChange={change((value) => setPriority(value as TaskPriority))}
            disabled={isSaving}
            className={FIELD}
          >
            {(Object.keys(priorityLabels) as TaskPriority[]).map((value) => (
              <option key={value} value={value}>
                {priorityLabels[value]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label
            htmlFor={`${formId}-place`}
            className="block text-sm font-medium text-[#2f2f37]"
          >
            Lugar (opcional)
          </label>
          <input
            id={`${formId}-place`}
            value={place}
            onChange={change(setPlace)}
            disabled={isSaving}
            maxLength={120}
            placeholder="Por ejemplo: portón norte"
            className={FIELD}
          />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-[#2f2f37]">
          Para cuándo (opcional)
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="date"
            aria-label="Día"
            value={dueDate}
            min={today()}
            onChange={change(setDueDate)}
            disabled={isSaving}
            className={FIELD}
          />
          <input
            type="time"
            aria-label="Hora"
            value={dueTime}
            onChange={change(setDueTime)}
            disabled={isSaving}
            className={FIELD}
          />
        </div>
        <p className="text-sm text-[#666670]">
          Con la hora sola, es para hoy. Con el día solo, hasta el final de ese
          día.
        </p>
      </fieldset>
      <div className="space-y-2">
        <label
          htmlFor={`${formId}-details`}
          className="block text-sm font-medium text-[#2f2f37]"
        >
          Detalle (opcional)
        </label>
        <textarea
          id={`${formId}-details`}
          value={details}
          onChange={change(setDetails)}
          disabled={isSaving}
          maxLength={500}
          rows={3}
          placeholder="Por ejemplo: hablar con buen trato y pedir que bajen la música"
          className={`${FIELD} resize-none`}
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSaving || !assigneeId || !title.trim()}
        className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60 sm:w-auto"
      >
        {isSaving ? "Asignando..." : "Asignar tarea"}
      </button>
      <p
        role="status"
        className="text-sm font-medium text-emerald-800 empty:hidden"
      >
        {savedFor
          ? `La tarea se asignó a ${savedFor}. Le llega una notificación.`
          : null}
      </p>
    </form>
  );
}
