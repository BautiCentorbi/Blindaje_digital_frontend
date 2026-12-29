import { priorityLabels, type TaskPriority } from "@/lib/api/tasks";

const tones: Record<TaskPriority, string> = {
  HIGH: "bg-no-soft text-no",
  MEDIUM: "bg-wait-soft text-wait",
  LOW: "bg-subtle text-body",
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${tones[priority]}`}
    >
      Prioridad {priorityLabels[priority].toLowerCase()}
    </span>
  );
}
