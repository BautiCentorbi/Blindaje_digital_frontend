import Link from "next/link";
import {
  ClipboardList,
  ShieldCheck,
  UserRound,
  BookText,
} from "lucide-react";
import { isSectionHidden } from "@/lib/features";
import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import { CurrentUserCard } from "./current-user-card";

const tiles: MobileActionTileProps[] = [
  {
    href: "/guardia/tareas",
    label: "Tareas",
    description: "Pendientes y activas",
    icon: ClipboardList,
    featured: true,
  },
  {
    href: "/guardia/rondas",
    label: "Rondas",
    description: "Control operativo",
    icon: ShieldCheck,
    featured: true,
  },
  {
    href: "/guardia/visitas",
    label: "Visitas",
    description: "Validaciones",
    icon: UserRound,
  },
  {
    href: "/guardia/bitacora",
    label: "Bitácora",
    description: "Eventos recientes",
    icon: BookText,
  },
];

export function GuardMobileHomeView() {
  return (
    <section className="space-y-5">
      <CurrentUserCard />

      <div className="grid grid-cols-2 gap-4">
        {tiles
          .filter(({ href }) => !isSectionHidden(href))
          .map((tile) => (
            <MobileActionTile key={tile.href} {...tile} />
          ))}
      </div>

      <GuardNoteButton className="w-full" />
    </section>
  );
}

type MobileActionTileProps = {
  href: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  featured?: boolean;
};

function MobileActionTile({
  href,
  label,
  description,
  icon: Icon,
  featured,
}: MobileActionTileProps) {
  return (
    <Link
      href={href}
      className={[
        "only:col-span-2 rounded-[28px] border p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)] transition active:scale-[0.99]",
        featured
          ? "border-violet-200 bg-violet-50"
          : "border-[#e7e7ee] bg-white",
      ].join(" ")}
    >
      <div
        className={[
          "flex h-12 w-12 items-center justify-center rounded-2xl",
          featured
            ? "bg-[#6D28D9] text-white"
            : "bg-[#f3f3f7] text-[#6a6a75]",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="mt-5">
        <p className="text-base font-semibold tracking-[-0.02em] text-[#18181b]">
          {label}
        </p>
        <p className="mt-1 text-sm leading-5 text-[#666670]">{description}</p>
      </div>
    </Link>
  );
}