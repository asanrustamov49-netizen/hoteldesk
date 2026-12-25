"use client";

import type { ComponentProps } from "react";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  options: readonly (readonly [value: string, name: string])[];
  /** Форма отправляется сразу после выбора. */
  auto?: boolean;
};

export function SelectField({ label, options, auto, onChange, ...props }: SelectFieldProps) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 font-medium">
      {label}
      <select
        className="field w-full font-normal"
        onChange={(event) => {
          onChange?.(event);
          if (auto) event.currentTarget.form?.requestSubmit();
        }}
        {...props}
      >
        {options.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
