type FilterChipsProps<Value extends string> = {
  label: string;
  options: readonly { value: Value; label: string }[];
  active: Value;
  onChange: (value: Value) => void;
  counts?: Partial<Record<Value, number>>;
};

/** Filtros de una lista, con cuántos hay de cada uno cuando se sabe. */
export function FilterChips<Value extends string>({
  label,
  options,
  active,
  onChange,
  counts,
}: FilterChipsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isActive = active === option.value;
        const count = counts?.[option.value];
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={[
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition active:scale-[0.97]",
              isActive
                ? "border-brand bg-brand-soft text-brand-strong"
                : "border-line bg-surface text-body hover:border-brand/40",
            ].join(" ")}
          >
            <span>{option.label}</span>
            {count === undefined ? null : (
              <span className="rounded-full bg-subtle px-2 py-0.5 text-xs tabular-nums text-body">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
