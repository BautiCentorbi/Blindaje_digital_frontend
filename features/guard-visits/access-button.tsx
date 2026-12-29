"use client";

import { useState } from "react";
import { ScanLine } from "lucide-react";
import { buttonClass } from "@/shared/ui/button-class";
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
        className={buttonClass("primary", className, "lg")}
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
