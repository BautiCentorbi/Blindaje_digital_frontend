import { formatMoment } from "@/lib/visits";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
import type { useAnnouncements } from "./use-announcements";

type AnnouncementListProps = {
  source: ReturnType<typeof useAnnouncements>;
  emptyMessage: string;
};

export function AnnouncementList({
  source: { announcements, hasMore, isLoading, isLive, error, loadMore },
  emptyMessage,
}: AnnouncementListProps) {
  return (
    <div className="space-y-4">
      {!isLive ? (
        <p
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Sin conexión en vivo. Reintentando: puede haber comunicados que
          todavía no ves.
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

      {announcements.map(({ id, title, body, authorName, createdAt }) => (
        <article
          key={id}
          className="rounded-[24px] border border-[#e7e7ee] bg-white p-5"
        >
          <h3 className="break-words text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
            {title}
          </h3>
          <p className="mt-2 whitespace-pre-line break-words text-base leading-7 text-[#1f1f24]">
            {body}
          </p>
          <p className="mt-3 break-words text-sm text-[#666670]">
            Enviado por {authorName},{" "}
            <time dateTime={createdAt}>{formatMoment(createdAt)}</time>
          </p>
        </article>
      ))}

      {announcements.length === 0 && !error ? (
        <p className="rounded-[24px] border border-dashed border-[#dcdce5] bg-white p-6 text-sm text-[#666670]">
          {isLoading ? "Cargando comunicados..." : emptyMessage}
        </p>
      ) : null}

      {hasMore ? (
        <LoadMoreButton isLoading={isLoading} onClick={loadMore} />
      ) : null}
    </div>
  );
}
