import { useId } from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

type PanelCardProps = {
  id?: string;
  /** Sección a la que pertenece, cuando el título no alcanza. */
  eyebrow?: string;
  title: string;
  /** Para qué sirve la sección, en una línea. */
  description?: string;
  icon?: LucideIcon;
  /** Cuántos elementos hay, al lado del título. */
  count?: number;
  /** Hay algo para hacer: se destaca sobre las demás. */
  needsAttention?: boolean;
  link?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
};

/** Sección de un panel, con acceso a su pantalla completa. */
export function PanelCard({
  id,
  eyebrow,
  title,
  description,
  icon: Icon,
  count,
  needsAttention = false,
  link,
  className = "",
  children,
}: PanelCardProps) {
  const titleId = useId();

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      // Adonde va el foco cuando la fila en la que se estaba deja de estar.
      data-focus-home
      className={`@container min-w-0 scroll-mt-24 rounded-card bg-surface p-4 sm:p-5 ${needsAttention ? "shadow-raised ring-2 ring-inset ring-wait" : "shadow-card"} ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {Icon ? (
            <span
              className={`flex h-9 w-9 shrink-0 @max-[17rem]:hidden items-center justify-center rounded-control ${needsAttention ? "bg-wait text-white" : "bg-subtle text-body"}`}
            >
              <Icon aria-hidden className="h-5 w-5" />
            </span>
          ) : null}
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-sm text-muted">{eyebrow}</p>
            ) : null}
            <h3
              className={`flex flex-wrap items-center gap-x-2 tracking-[-0.02em] text-ink ${Icon ? "text-lg font-bold @xs:text-xl" : "text-xl font-semibold"}`}
            >
              <span id={titleId}>{title}</span>
              {count ? (
                <span
                  className={`min-w-8 rounded-full px-2.5 py-0.5 text-center text-base font-bold tabular-nums ${needsAttention ? "bg-wait text-white" : "bg-brand-soft text-brand-strong"}`}
                >
                  {count}
                </span>
              ) : null}
            </h3>
          </div>
        </div>
        {link ? (
          <Link
            href={link.href}
            className="inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-control text-sm font-semibold text-brand transition hover:text-brand-strong"
          >
            {description ? (
              <>
                {/* En una tarjeta angosta alcanza con "Ver": el título ya dice qué. */}
                <span aria-hidden className="@md:hidden">
                  Ver
                </span>
                <span className="@max-md:sr-only">{link.label}</span>
              </>
            ) : (
              link.label
            )}
            <ChevronRight aria-hidden className="h-4 w-4" />
          </Link>
        ) : null}
      </div>
      {/* Debajo de todo el encabezado: así tiene el ancho entero y entra en una línea. */}
      {description ? (
        <p className="mt-1 text-sm text-muted">{description}</p>
      ) : null}
      {children}
    </section>
  );
}
