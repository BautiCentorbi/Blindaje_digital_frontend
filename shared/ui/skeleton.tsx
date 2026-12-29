/** Ocupa el lugar de las filas que están por llegar, para que la pantalla no salte. */
export function SkeletonRows({ label, rows = 2 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="mt-4 space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="flex animate-pulse items-center gap-3 motion-reduce:animate-none"
        >
          <div className="h-11 w-11 shrink-0 rounded-control bg-line/70" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded bg-line/70" />
            <div className="h-3 w-1/2 rounded bg-line/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
