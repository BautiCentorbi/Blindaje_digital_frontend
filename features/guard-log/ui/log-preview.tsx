import type { LogEntry } from "@/lib/api/log";
import { LogRow } from "./log-row";

type LogPreviewProps = {
  entries: LogEntry[];
  isLoading: boolean;
  error: string | null;
  emptyMessage?: string;
};

const MAX_ENTRIES = 5;

/** Los últimos registros, para un panel. */
export function LogPreview({
  entries,
  isLoading,
  error,
  emptyMessage = "Todavía no hay registros.",
}: LogPreviewProps) {
  if (entries.length === 0) {
    return (
      <p className="mt-5 text-sm text-[#666670]">
        {error ?? (isLoading ? "Cargando registros..." : emptyMessage)}
      </p>
    );
  }
  return (
    <ul className="mt-2 divide-y divide-[#efeff4]">
      {entries.slice(0, MAX_ENTRIES).map((entry) => (
        <LogRow key={entry.id} entry={entry} />
      ))}
    </ul>
  );
}
