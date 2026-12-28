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
      className="flex items-center gap-3 rounded-[24px] border border-violet-200 bg-violet-50 p-4"
    >
      <Megaphone aria-hidden className="h-5 w-5 shrink-0 text-[#6D28D9]" />
      <span className="min-w-0">
        <span className="block text-sm text-[#4f4f59]">
          {latest.residentId
            ? "Mensaje de la administración para tu residencia"
            : "Comunicado de la administración"}
        </span>
        <span className="block break-words text-base font-medium text-[#1f1f24]">
          {latest.title}
        </span>
      </span>
    </Link>
  );
}
