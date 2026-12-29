import { Megaphone } from "lucide-react";
import { formatUnit } from "@/lib/units";
import { formatMoment } from "@/lib/visits";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { Notice } from "@/shared/ui/notice";
import { SkeletonRows } from "@/shared/ui/skeleton";
import type { Announcement } from "@/lib/api/announcements";
import type { useAnnouncements } from "./use-announcements";

type AnnouncementListProps = {
  source: ReturnType<typeof useAnnouncements>;
  emptyMessage: string;
  /** La administración ve a qué residencia fue cada uno; la casa, que es solo suyo. */
  isAdmin?: boolean;
  /** Los posteriores a este se marcan como nuevos. */
  newerThan?: number;
};

function recipientOf(
  { residentId, residence, unit }: Announcement,
  isAdmin: boolean,
) {
  if (!residentId) return isAdmin ? "Para todas las residencias" : null;
  if (!isAdmin) return "Solo para tu residencia";
  const name = [unit ? formatUnit(unit) : null, residence]
    .filter(Boolean)
    .join(" · ");
  return `Para ${name}`;
}

export function AnnouncementList({
  source: { announcements, hasMore, isLoading, isLive, error, loadMore },
  emptyMessage,
  isAdmin = false,
  newerThan,
}: AnnouncementListProps) {
  return (
    <div className="space-y-4">
      {!isLive ? (
        <Notice tone="offline">
          Sin conexión en vivo. Reintentando: puede haber comunicados que
          todavía no ves.
        </Notice>
      ) : null}

      {error ? <Notice tone="error">{error}</Notice> : null}

      {announcements.map((announcement) => {
        const { id, title, body, authorName, createdAt } = announcement;
        const recipient = recipientOf(announcement, isAdmin);
        const isNew = newerThan !== undefined && id > newerThan;
        return (
          <article
            key={id}
            className={`rounded-card bg-surface p-4 shadow-card sm:p-5 ${isNew ? "ring-2 ring-inset ring-brand" : ""}`}
          >
            {isNew || recipient ? (
              <p className="mb-2 flex flex-wrap gap-2 text-xs font-semibold">
                {isNew ? (
                  <span className="rounded-full bg-brand px-3 py-1 text-white">
                    Nuevo
                  </span>
                ) : null}
                {recipient ? (
                  <span
                    className={`min-w-0 wrap-anywhere rounded-full px-3 py-1 ${announcement.residentId ? "bg-brand-soft text-brand-strong" : "bg-subtle text-body"}`}
                  >
                    {recipient}
                  </span>
                ) : null}
              </p>
            ) : null}
            <h3 className="wrap-anywhere text-xl font-semibold tracking-[-0.02em] text-ink">
              {title}
            </h3>
            <p className="mt-2 whitespace-pre-line wrap-anywhere text-base leading-7 text-body">
              {body}
            </p>
            <p className="mt-3 wrap-anywhere text-sm text-muted">
              Enviado por {authorName},{" "}
              <time dateTime={createdAt}>{formatMoment(createdAt)}</time>
            </p>
          </article>
        );
      })}

      {announcements.length === 0 && !error ? (
        isLoading ? (
          <SkeletonRows label="Cargando comunicados..." />
        ) : (
          <div className="flow-root rounded-card bg-surface px-4 pb-4 shadow-card">
            <EmptyState icon={Megaphone} title={emptyMessage} />
          </div>
        )
      ) : null}

      {hasMore ? (
        <LoadMoreButton isLoading={isLoading} onClick={loadMore} />
      ) : null}
    </div>
  );
}
