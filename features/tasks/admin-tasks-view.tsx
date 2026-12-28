"use client";

import { TaskForm } from "./task-form";
import { TaskLists } from "./task-lists";
import { useTasks } from "./use-tasks";

export function AdminTasksView() {
  const source = useTasks();

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <div className="rounded-[24px] border border-[#e7e7ee] bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
          Nueva tarea
        </h2>
        <TaskForm onSaved={source.save} />
      </div>
      <TaskLists
        source={source}
        isAdmin
        emptyOpen="No hay tareas pendientes."
      />
    </section>
  );
}
