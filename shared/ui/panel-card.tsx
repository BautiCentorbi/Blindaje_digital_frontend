import Link from "next/link";
import { ChevronRight } from "lucide-react";

type PanelCardProps = {
  id?: string;
  /** Sección a la que pertenece, cuando el título no alcanza. */
  eyebrow?: string;
  title: string;
  /** Cuántos elementos hay, al lado del título. */
  count?: number;
  link?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
};

/** Sección de un panel, con acceso a su pantalla completa. */
export function PanelCard({
  id,
  eyebrow,
  title,
  count,
  link,
  className = "",
  children,
}: PanelCardProps) {
  return (
    <section
      id={id}
      className={`min-w-0 scroll-mt-24 rounded-card bg-surface p-4 shadow-card sm:p-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-sm text-muted">{eyebrow}</p>
          ) : null}
          <h3 className="flex items-center gap-2 text-xl font-semibold tracking-[-0.02em] text-ink">
            {title}
            {count ? (
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-sm font-semibold tabular-nums text-body">
                {count}
              </span>
            ) : null}
          </h3>
        </div>
        {link ? (
          <Link
            href={link.href}
            className="inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-control text-sm font-semibold text-body transition hover:text-brand"
          >
            {link.label}
            <ChevronRight aria-hidden className="h-4 w-4" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}
