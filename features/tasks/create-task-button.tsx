"use client";

import { useRef, useState } from "react";
import { ClipboardList } from "lucide-react";
import type { LogEntry } from "@/lib/api/log";
import { useAuth } from "@/lib/auth/auth-context";
import { CloseButton } from "@/shared/ui/close-button";
import { TaskForm } from "./task-form";

const CONFIRMATION_MS = 5_000;

/** En cada novedad, para la administración: pedirle a alguien del personal que se ocupe. */
export function CreateTaskButton({ note }: { note: LogEntry }) {
  const { user } = useAuth();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [assignedTo, setAssignedTo] = useState<string | null>(null);

  if (user?.role !== "admin_global" || !note.note) return null;

  function close() {
    dialogRef.current?.close();
    setIsOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAssignedTo(null);
          setIsOpen(true);
          // Se muestra recién cuando el formulario ya está en la página.
          requestAnimationFrame(() => dialogRef.current?.showModal());
        }}
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
      >
        <ClipboardList aria-hidden className="h-4 w-4" />
        Crear tarea
      </button>
      {assignedTo ? (
        <p role="status" className="mt-2 text-sm font-medium text-emerald-800">
          Tarea asignada a {assignedTo}.
        </p>
      ) : null}

      <dialog
        ref={dialogRef}
        onClose={() => setIsOpen(false)}
        aria-label="Crear tarea"
        className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h3 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
            Crear tarea
          </h3>
          <CloseButton onClick={close} />
        </div>
        {isOpen ? (
          <TaskForm
            note={{ id: note.id, text: note.note }}
            onSaved={(task) => {
              setAssignedTo(task.assigneeName);
              close();
              setTimeout(() => setAssignedTo(null), CONFIRMATION_MS);
            }}
          />
        ) : null}
      </dialog>
    </>
  );
}
