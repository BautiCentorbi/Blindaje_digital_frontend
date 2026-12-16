import { X } from "lucide-react";

/** La cruz de arriba a la derecha de cada ventana. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Cerrar"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#e4e4ea] bg-white text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
    >
      <X className="h-5 w-5" />
    </button>
  );
}
