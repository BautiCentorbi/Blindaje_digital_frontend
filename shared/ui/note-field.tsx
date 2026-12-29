import { useId } from "react";
import { findNoteProblem, MAX_NOTE_LENGTH } from "@/lib/visits";
import { fieldClass, labelClass } from "./field-class";

type NoteFieldProps = {
  label: string;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  value: string;
  onChange: (value: string) => void;
};

/** Texto corto que queda en la bitácora. */
export function NoteField({
  label,
  placeholder,
  rows = 2,
  maxLength = MAX_NOTE_LENGTH,
  value,
  onChange,
}: NoteFieldProps) {
  const id = useId();
  const problem = findNoteProblem(value);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={problem !== null}
        aria-describedby={problem ? `${id}-problem` : undefined}
        className={`${fieldClass} resize-none`}
      />
      {problem ? (
        <p
          id={`${id}-problem`}
          role="alert"
          className="text-sm font-medium text-no"
        >
          {problem}
        </p>
      ) : null}
    </div>
  );
}
