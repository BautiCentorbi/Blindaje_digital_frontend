"use client";

import { useEffect, useRef, useState } from "react";
import { DoorClosed, LoaderCircle } from "lucide-react";
import { buttonClass } from "@/shared/ui/button-class";

type ExitButtonProps = {
  visitorName: string;
  /** Devuelve si la salida quedó registrada. */
  onConfirm: () => Promise<boolean>;
  onDone?: () => void;
  /** Mientras pregunta o registra, la fila no puede salir de la vista. */
  onOpenChange?: (isOpen: boolean) => void;
  className?: string;
};

/**
 * La salida no se puede deshacer: la bitácora no borra registros. Por eso se confirma en el
 * lugar, con el nombre a la vista.
 */
export function ExitButton({
  visitorName,
  onConfirm,
  onDone,
  onOpenChange,
  className = "",
}: ExitButtonProps) {
  const [step, setStep] = useState<"idle" | "asking" | "saving">("idle");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const shouldReturnFocus = useRef(false);

  // Al preguntar, el foco queda en "Cancelar": apretar dos veces Enter no registra nada.
  useEffect(() => {
    if (step === "asking") cancelRef.current?.focus();
    if (step === "idle" && shouldReturnFocus.current) {
      shouldReturnFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [step]);

  function cancel() {
    shouldReturnFocus.current = true;
    setStep("idle");
    onOpenChange?.(false);
  }

  async function confirm() {
    setStep("saving");
    if (await onConfirm()) onDone?.();
    setStep("idle");
    onOpenChange?.(false);
  }

  if (step === "idle") {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setStep("asking");
          onOpenChange?.(true);
        }}
        className={buttonClass("secondary", `min-h-11 px-4 ${className}`)}
      >
        <DoorClosed aria-hidden className="h-4 w-4" />
        Registrar salida
      </button>
    );
  }

  const isSaving = step === "saving";
  return (
    <div
      role="group"
      aria-label={`Confirmar la salida de ${visitorName}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isSaving) cancel();
      }}
      className="w-full animate-enter rounded-control bg-info-soft p-3"
    >
      <p className="wrap-anywhere text-base font-semibold text-ink">
        ¿Registrar la salida de {visitorName}?
      </p>
      <p className="mt-0.5 text-sm text-body">
        Queda en la bitácora y no se puede borrar.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isSaving}
          onClick={confirm}
          className={buttonClass("success")}
        >
          {isSaving ? (
            <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" />
          ) : null}
          {isSaving ? "Registrando..." : "Confirmar salida"}
        </button>
        <button
          ref={cancelRef}
          type="button"
          disabled={isSaving}
          onClick={cancel}
          className={buttonClass("secondary")}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
