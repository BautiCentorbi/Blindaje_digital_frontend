import { fieldClass, labelClass } from "./field-class";

type Companion = {
  fullName: string;
  documentId: string;
};

type CompanionsFormProps = {
  count: number;
  companions: Companion[];
  onChangeCount: (count: number) => void;
  onChangeCompanion: (
    index: number,
    field: "fullName" | "documentId",
    value: string,
  ) => void;
  /** Si está, ofrece leer el DNI de cada acompañante con la cámara. */
  onScan?: (index: number) => void;
};

export function CompanionsForm({
  count,
  companions,
  onChangeCount,
  onChangeCompanion,
  onScan,
}: CompanionsFormProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label
          htmlFor="companions-count"
          className={labelClass}
        >
          Cantidad de acompañantes
        </label>

        <select
          id="companions-count"
          value={count}
          onChange={(e) => onChangeCount(Number(e.target.value))}
          className={fieldClass}
        >
          <option value={0}>0</option>
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
          <option value={4}>4</option>
        </select>
      </div>

      {count > 0 ? (
        <div className="space-y-3">
          {companions.slice(0, count).map((companion, index) => (
            <div
              key={index}
              className="rounded-control bg-subtle p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-ink">
                  Acompañante {index + 1}
                </p>
                {onScan ? (
                  <button
                    type="button"
                    onClick={() => onScan(index)}
                    className="min-h-11 text-sm font-semibold text-brand underline"
                  >
                    Leer DNI
                  </button>
                ) : null}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={companion.fullName}
                  onChange={(e) =>
                    onChangeCompanion(index, "fullName", e.target.value)
                  }
                  aria-label={`Nombre completo del acompañante ${index + 1}`}
                  placeholder="Nombre completo"
                  className={fieldClass}
                />

                <input
                  type="text"
                  value={companion.documentId}
                  onChange={(e) =>
                    onChangeCompanion(index, "documentId", e.target.value)
                  }
                  aria-label={`DNI del acompañante ${index + 1}`}
                  placeholder="DNI"
                  className={fieldClass}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}