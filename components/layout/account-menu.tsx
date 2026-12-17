"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { roleLabels } from "@/lib/auth/auth-utils";

const itemClass =
  "flex min-h-12 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-medium text-[#1f1f24] transition hover:bg-[#f4f4f8]";

/** Quién está usando la app, con cómo salir. */
export function AccountMenu() {
  const { user, logout, leaveMember } = useAuth();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const name = user?.member?.fullName ?? user?.name;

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
    <div ref={menuRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-label={`Cuenta de ${name}`}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex items-center gap-3 rounded-2xl border border-[#e4e4ea] bg-white px-3 py-2.5 transition hover:border-violet-200"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-sm font-semibold text-[#6D28D9]">
          {name?.slice(0, 2).toUpperCase()}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-medium text-[#212129]">
            {name}
          </span>
          <span className="block text-xs text-[#666670]">
            {roleLabels[user.role]}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className="hidden h-4 w-4 text-[#8a8a95] sm:block"
        />
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-[#e4e4ea] bg-white p-2 shadow-lg">
          <p className="break-words px-3 pb-2 pt-1 text-sm text-[#666670] sm:hidden">
            {name}, {roleLabels[user.role].toLowerCase()}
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
