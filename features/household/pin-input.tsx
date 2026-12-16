"use client";

import { useId } from "react";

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
      <label htmlFor={id} className="text-sm font-medium text-[#2f2f37]">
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
        className="h-14 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-2xl tracking-[0.4em] text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );
}
