"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { AnnouncementList } from "./announcement-list";
import { saveLastRead } from "./last-read";
import { useAnnouncements } from "./use-announcements";

export function ResidentAnnouncementsView() {
  const { user } = useAuth();
  const source = useAnnouncements();
  const memberId = user?.member?.id;
  const latestId = source.announcements[0]?.id;

  useEffect(() => {
    if (memberId && latestId) saveLastRead(memberId, latestId);
  }, [memberId, latestId]);

  return (
    <section className="mx-auto max-w-3xl">
      <AnnouncementList
        source={source}
        emptyMessage="Todavía no hay comunicados. Si la administración envía uno, aparece acá."
      />
    </section>
  );
}
