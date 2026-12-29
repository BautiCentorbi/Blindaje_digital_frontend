import type { LogEntry } from "@/lib/api/log";
import { NotebookPen } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { LogRow } from "./log-row";

type LogPreviewProps = {
  entries: LogEntry[];
  isLoading: boolean;
  error: string | null;
  emptyMessage?: string;
  max?: number;
};

/** Los últimos registros, para un panel. */
export function LogPreview({
  entries,
  isLoading,
  error,
  emptyMessage = "Todavía no hay registros.",
  max = 5,
}: LogPreviewProps) {
  if (entries.length === 0) {
    if (isLoading && !error) {
      return <SkeletonRows label="Cargando registros..." rows={3} />;
    }
    return <EmptyState icon={NotebookPen} title={error ?? emptyMessage} />;
  }
  return (
    <ul className="mt-2 divide-y divide-line">
      {entries.slice(0, max).map((entry) => (
        <LogRow key={entry.id} entry={entry} />
      ))}
    </ul>
  );
}
