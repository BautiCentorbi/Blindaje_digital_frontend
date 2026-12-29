/**
 * Acciones de una pantalla. En el teléfono quedan fijas abajo, al alcance del pulgar; la
 * primera es la principal y se queda con el lugar que sobra.
 */
export function ThumbBar({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-thumb-bar
      className={`grid auto-cols-fr grid-flow-col gap-2 max-md:flex max-md:[&>button]:whitespace-nowrap max-md:[&>button]:px-3 max-md:[&>button:first-child]:flex-1 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-line max-md:bg-surface max-md:p-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] ${className}`}
    >
      {children}
    </div>
  );
}
