import Link from "next/link";

type PanelCardProps = {
  eyebrow: string;
  title: string;
  link?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
};

/** Sección de un panel, con acceso a su pantalla completa. */
export function PanelCard({
  eyebrow,
  title,
  link,
  className = "",
  children,
}: PanelCardProps) {
  return (
    <article
      className={`rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)] ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#6D28D9]">{eyebrow}</p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#18181b]">
            {title}
          </h3>
        </div>
        {link ? (
          <Link
            href={link.href}
            className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-[#6D28D9] transition hover:text-violet-800"
          >
            {link.label}
          </Link>
        ) : null}
      </div>
      {children}
    </article>
  );
}
