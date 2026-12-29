import type { LucideIcon } from "lucide-react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  /** Qué hacer ahora. */
  children?: React.ReactNode;
};

/** Cuando no hay nada para mostrar, dice qué significa y cómo seguir. */
export function EmptyState({ icon: Icon, title, children }: EmptyStateProps) {
  return (
    <div className="mt-4 flex items-center gap-3 rounded-control bg-subtle p-4">
      <Icon aria-hidden className="h-6 w-6 shrink-0 text-muted" />
      <div className="min-w-0 text-sm">
        <p className="font-semibold text-ink">{title}</p>
        {children ? <p className="mt-0.5 text-muted">{children}</p> : null}
      </div>
    </div>
  );
}
