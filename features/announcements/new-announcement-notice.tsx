"use client";

import Link from "next/link";
import { Megaphone } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { getLastRead } from "./last-read";
import { useAnnouncements } from "./use-announcements";

/** En la pantalla principal: hay un comunicado que esta persona todavía no abrió. */
export function NewAnnouncementNotice() {
  const { user } = useAuth();
  const { announcements } = useAnnouncements();
  const memberId = user?.member?.id;
  const latest = announcements[0];
  if (!memberId || !latest || latest.id <= getLastRead(memberId)) return null;

  return (
    <Link
      href="/residentes/comunicados"
      className="flex min-h-16 items-center gap-3 rounded-card bg-brand-soft p-4 ring-2 ring-inset ring-brand/30 transition hover:ring-brand active:scale-[0.99]"
    >
      <Megaphone aria-hidden className="h-6 w-6 shrink-0 text-brand" />
      <span className="min-w-0">
        <span className="block text-sm text-body">
          {latest.residentId
            ? "Mensaje de la administración para tu residencia"
            : "Comunicado de la administración"}
        </span>
        <span className="block wrap-anywhere text-lg font-semibold text-ink">
          {latest.title}
        </span>
      </span>
    </Link>
  );
}
