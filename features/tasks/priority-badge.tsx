import { priorityLabels, type TaskPriority } from "@/lib/api/tasks";

const tones: Record<TaskPriority, string> = {
  HIGH: "bg-red-50 text-red-700",
  MEDIUM: "bg-amber-50 text-amber-800",
  LOW: "bg-[#f3f3f7] text-[#4f4f59]",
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
