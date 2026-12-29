import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { ClipboardCheck } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import { Notice } from "@/shared/ui/notice";
import { SkeletonRows } from "@/shared/ui/skeleton";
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
        <Notice tone="offline">
          Sin conexión en vivo. Reintentando: puede haber tareas que todavía no
          ves.
        </Notice>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">
          Pendientes{open.length > 0 ? ` (${open.length})` : null}
        </h2>
        {open.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            isAdmin={isAdmin}
            onSaved={save}
          />
        ))}
        {open.length === 0 && !error ? (
          <div className="flow-root rounded-card bg-surface px-4 pb-4 shadow-card">
            {isLoading ? (
              <SkeletonRows label="Cargando tareas..." />
            ) : (
              <EmptyState icon={ClipboardCheck} title={emptyOpen} />
            )}
          </div>
        ) : null}
      </div>

      {done.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">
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
