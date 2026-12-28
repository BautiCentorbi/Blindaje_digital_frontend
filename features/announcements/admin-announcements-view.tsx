"use client";

import { AnnouncementForm } from "./announcement-form";
import { AnnouncementList } from "./announcement-list";
import { useAnnouncements } from "./use-announcements";

export function AdminAnnouncementsView() {
  const source = useAnnouncements();

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <AnnouncementForm onSent={(announcement) => source.add([announcement])} />
      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
          Enviados
        </h2>
        <AnnouncementList
          source={source}
          isAdmin
          emptyMessage="Todavía no se envió ningún comunicado."
        />
      </div>
    </section>
  );
}
