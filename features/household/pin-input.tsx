"use client";

import { useId } from "react";
import { fieldClass, labelClass } from "@/shared/ui/field-class";

export const isValidPin = (pin: string) => /^\d{4,6}$/.test(pin);

type PinInputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  isNew?: boolean;
};

export function PinInput({
  label,
  value,
  onChange,
  autoFocus,
  isNew = false,
}: PinInputProps) {
  const id = useId();

  return (
    <div className="space-y-2">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete={isNew ? "new-password" : "off"}
        autoFocus={autoFocus}
        maxLength={6}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        className={`${fieldClass} h-14 text-2xl! tracking-[0.4em]`}
      />
    </div>
  );
}
