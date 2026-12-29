import { X } from "lucide-react";

/** La cruz de arriba a la derecha de cada ventana. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Cerrar"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-muted transition hover:bg-subtle hover:text-ink active:scale-[0.97]"
    >
      <X className="h-5 w-5" />
    </button>
  );
}
