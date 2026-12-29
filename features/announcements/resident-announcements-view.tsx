"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { AnnouncementList } from "./announcement-list";
import { getLastRead, saveLastRead } from "./last-read";
import { useAnnouncements } from "./use-announcements";

export function ResidentAnnouncementsView() {
  const { user } = useAuth();
  const source = useAnnouncements();
  const memberId = user?.member?.id;
  const latestId = source.announcements[0]?.id;
  // Lo leído al entrar: después se guarda lo último, y lo nuevo sigue marcado.
  const [readUpTo] = useState(() =>
    // Sin lectura guardada en este dispositivo no hay con qué comparar.
    memberId ? getLastRead(memberId) || undefined : undefined,
  );

  useEffect(() => {
    if (memberId && latestId) saveLastRead(memberId, latestId);
  }, [memberId, latestId]);

  return (
    <section className="mx-auto max-w-3xl">
      <AnnouncementList
        source={source}
        newerThan={readUpTo}
        emptyMessage="Todavía no hay comunicados. Si la administración envía uno, aparece acá."
      />
    </section>
  );
}
