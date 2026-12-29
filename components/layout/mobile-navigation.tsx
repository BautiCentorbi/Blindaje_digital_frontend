"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { SidebarContent } from "./sidebar";

/** Botón y panel de navegación para pantallas chicas. */
export function MobileNavigation() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  // En pantallas grandes el panel no se ve, pero abierto seguiría bloqueando la página.
  useEffect(() => {
    const isLarge = window.matchMedia("(min-width: 64rem)");
    const handleChange = () => {
      if (isLarge.matches) dialogRef.current?.close();
    };
    isLarge.addEventListener("change", handleChange);
    return () => isLarge.removeEventListener("change", handleChange);
  }, []);

  function open() {
    setIsOpen(true);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label="Abrir navegación"
        className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-line bg-surface text-body transition active:scale-[0.97]"
      >
        <Menu className="h-5 w-5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Navegación"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-0 h-dvh max-h-none w-[min(320px,85vw)] max-w-none bg-surface text-ink backdrop:bg-ink/40 open:animate-enter"
      >
        {isOpen ? (
          <div className="relative flex h-full flex-col">
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar navegación"
              className="absolute right-3 top-2.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-control bg-surface text-body transition active:scale-[0.97]"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={close} />
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
