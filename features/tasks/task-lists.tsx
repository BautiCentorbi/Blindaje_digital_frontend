import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { TaskCard } from "./task-card";
import type { useTasks } from "./use-tasks";

type TaskListsProps = {
  source: ReturnType<typeof useTasks>;
  isAdmin: boolean;
  emptyOpen: string;
};

/** Pendientes primero; abajo, las hechas. */
export function TaskLists({ source, isAdmin, emptyOpen }: TaskListsProps) {
  const {
    open,
    done,
    hasMoreDone,
    isLoading,
    isLive,
    error,
    save,
    loadMoreDone,
  } = source;

  return (
    <div className="space-y-8">
      {!isLive ? (
        <p
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Sin conexión en vivo. Reintentando: puede haber tareas que todavía no
          ves.
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
          Pendientes
        </h2>
        {open.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            isAdmin={isAdmin}
            onSaved={save}
          />
        ))}
        {open.length === 0 ? (
          <p className="rounded-[24px] border border-dashed border-[#dcdce5] bg-white p-6 text-sm text-[#666670]">
            {isLoading ? "Cargando tareas..." : emptyOpen}
          </p>
        ) : null}
      </div>

      {done.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
            Hechas
          </h2>
          {done.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isAdmin={isAdmin}
              onSaved={save}
            />
          ))}
          {hasMoreDone ? (
            <LoadMoreButton isLoading={isLoading} onClick={loadMoreDone} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
