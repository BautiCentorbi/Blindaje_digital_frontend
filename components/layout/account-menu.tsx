"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { roleLabels } from "@/lib/auth/auth-utils";

const itemClass =
  "flex min-h-12 w-full items-center gap-2 rounded-control px-3 text-left text-sm font-medium text-ink transition hover:bg-subtle";

/** Quién está usando la app, con cómo salir. */
export function AccountMenu() {
  const { user, logout, leaveMember } = useAuth();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const name = user?.member?.fullName ?? user?.name;
  /** El personal comparte equipos: en el teléfono también tiene que verse con qué cuenta está. */
  const isStaff = user?.role !== "resident";

  useEffect(() => {
    if (!isOpen) return;

    function handlePointer(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  if (!user) return null;

  return (
    <div ref={menuRef} className="relative min-w-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-label={`Cuenta de ${name}`}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-control p-1 transition hover:bg-subtle active:scale-[0.97] sm:pr-3"
      >
        <span
          className={`h-10 w-10 shrink-0 items-center justify-center rounded-full bg-subtle text-sm font-semibold text-body ${isStaff ? "hidden sm:flex" : "flex"}`}
        >
          {name?.slice(0, 2).toUpperCase()}
        </span>
        <span
          className={`min-w-0 text-right sm:max-w-64 sm:text-left ${isStaff ? "block max-w-40" : "hidden sm:block"}`}
        >
          <span className="block truncate text-sm font-semibold text-ink">
            {name}
          </span>
          <span className="block truncate text-xs text-muted">
            {roleLabels[user.role]}
            {user.tenantName ? ` · ${user.tenantName}` : null}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className="hidden h-4 w-4 text-muted sm:block"
        />
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-full mt-2 w-60 animate-enter rounded-card border border-line bg-surface p-2 shadow-raised">
          <p className="break-words px-3 pb-2 pt-1 text-sm text-muted">
            {name}, {roleLabels[user.role].toLowerCase()}
            {user.tenantName ? ` de ${user.tenantName}` : null}
          </p>
          {user.member ? (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                leaveMember();
              }}
              className={itemClass}
            >
              Cambiar de persona
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className={itemClass}
          >
            <LogOut aria-hidden className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}
