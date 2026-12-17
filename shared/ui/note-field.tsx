import { useId } from "react";
import { findNoteProblem, MAX_NOTE_LENGTH } from "@/lib/visits";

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
      <label htmlFor={id} className="block text-sm font-medium text-[#2f2f37]">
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
        className="w-full resize-none rounded-2xl border border-[#dddde6] bg-white px-4 py-3 text-base text-[#1f1f24] outline-none placeholder:text-[#767680] focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
      {problem ? (
        <p
          id={`${id}-problem`}
          role="alert"
          className="text-sm font-medium text-red-700"
        >
          {problem}
        </p>
      ) : null}
    </div>
  );
}
