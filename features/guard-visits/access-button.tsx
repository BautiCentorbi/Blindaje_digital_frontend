"use client";

import { useState } from "react";
import { ScanLine } from "lucide-react";
import { AccessFlow } from "./access-flow";

type AccessButtonProps = {
  className?: string;
};

/** Empieza un ingreso o una salida leyendo el DNI. */
export function AccessButton({
  className = "",
}: AccessButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 ${className}`}
      >
        <ScanLine aria-hidden className="h-5 w-5" />
        Leer DNI
      </button>
      {isOpen ? (
        <AccessFlow onClose={() => setIsOpen(false)} />
      ) : null}
    </>
  );
}
