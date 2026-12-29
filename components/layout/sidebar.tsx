"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getNavigation } from "@/lib/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultRouteByRole } from "@/lib/auth/auth-utils";
import Image from "next/image";
import { buttonClass } from "@/shared/ui/button-class";

/** Contenido del menú; en el celular se muestra dentro de MobileNavigation. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, leaveMember } = useAuth();
  const items = getNavigation(user?.role);
  // Solo la ruta más específica queda marcada.
  const activeHref = items
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((left, right) => right.length - left.length)[0];

  function handleLogout() {
    logout();
    router.push("/login");
  }

  return (
    <>
      <div className="flex h-16 shrink-0 items-center px-5 sm:h-[4.5rem]">
        <Link
          href={user ? getDefaultRouteByRole(user.role) : "/login"}
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2 rounded-control"
        >
          <Image
            src="/logos/BDigital-Logo_Symbol-Purple.webp"
            width={540}
            height={540}
            alt="Logo"
            className="h-10 w-10"
          />
          <Image
            src="/logos/BDigital-Logo_Text.webp"
            width={540}
            height={540}
            alt="Logo"
            className="h-11 w-auto"
          />
        </Link>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <nav aria-label="Secciones" className="space-y-1">
          {items.map((item) => {
            const isActive = item.href === activeHref;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "flex min-h-12 items-center gap-3 rounded-control px-3 text-base transition active:scale-[0.98]",
                  isActive
                    ? "bg-brand-soft font-semibold text-brand-strong"
                    : "font-medium text-body hover:bg-subtle hover:text-ink",
                ].join(" ")}
              >
                <Icon aria-hidden className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="border-t border-line p-4">
        {user?.role === "resident" && user.member ? (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              leaveMember();
            }}
            className={buttonClass("secondary", "mb-3 min-h-11 w-full")}
          >
            Cambiar de persona
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleLogout}
          className={buttonClass("secondary", "min-h-11 w-full")}
        >
          <LogOut aria-hidden className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden h-screen overflow-hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:flex-col">
      <SidebarContent />
    </aside>
  );
}
