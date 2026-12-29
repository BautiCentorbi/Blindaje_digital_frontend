import { CloseButton } from "./close-button";

const widths = {
  sm: "sm:w-[min(480px,calc(100vw-2rem))]",
  md: "sm:w-[min(600px,calc(100vw-2rem))]",
  lg: "sm:w-[min(896px,calc(100vw-2rem))]",
};

/** Ventanas: en el teléfono salen de abajo, al alcance del pulgar; en lo demás, al centro. */
export const dialogClass = (width: keyof typeof widths = "sm") =>
  `pointer-events-auto m-0 mt-auto max-h-[94dvh] w-full max-w-none overflow-y-auto rounded-t-card bg-surface px-4 pb-4 text-ink shadow-raised backdrop:bg-ink/50 open:animate-enter sm:m-auto sm:rounded-card sm:px-6 sm:pb-6 ${widths[width]}`;

type DialogHeaderProps = {
  titleId: string;
  title: string;
  onClose: () => void;
  /** Qué clase de ventana es, cuando el título es un nombre. */
  eyebrow?: string;
};

/** Título y cruz, siempre a la vista aunque el contenido se desplace. */
export function DialogHeader({
  titleId,
  title,
  onClose,
  eyebrow,
}: DialogHeaderProps) {
  return (
    <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-surface pb-2 pt-4 sm:pt-5">
      <div className="min-w-0 pt-1.5">
        {eyebrow ? <p className="text-sm text-muted">{eyebrow}</p> : null}
        <h3
          id={titleId}
          className="wrap-anywhere text-2xl font-semibold tracking-[-0.02em] text-ink"
        >
          {title}
        </h3>
      </div>
      <CloseButton onClick={onClose} />
    </div>
  );
}

/**
 * Las acciones de la ventana, pegadas abajo mientras se recorre lo demás. Con poco alto, como
 * en el teléfono acostado, van al final: fijas no dejarían ver nada.
 */
export function DialogFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 mt-4 border-t border-line bg-surface p-4 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6 [@media(max-height:32rem)]:static">
      {children}
    </div>
  );
}
