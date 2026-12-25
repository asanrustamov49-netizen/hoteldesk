"use client";

import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "./icon";

/** Небольшое число: две кнопки вместо набора. */
export function Stepper({
  label,
  name,
  min = 1,
  max,
  defaultValue = min,
  auto,
  onPick,
}: {
  label: string;
  name?: string;
  min?: number;
  max: number;
  defaultValue?: number;
  /** Форма отправляется сразу после выбора. */
  auto?: boolean;
  onPick?: (value: number) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);

  const button = (step: 1 | -1, title: string) => (
    <button
      type="button"
      aria-label={`${label}: ${title}`}
      disabled={value + step < min || value + step > max}
      onClick={(event) => {
        const { form } = event.currentTarget;
        flushSync(() => setValue(value + step));
        onPick?.(value + step);
        if (auto) form?.requestSubmit();
      }}
      className="grid size-11 place-items-center rounded-lg text-cherry hover:bg-tint disabled:text-border-strong disabled:opacity-50"
    >
      <Icon name={step > 0 ? "plus" : "minus"} />
    </button>
  );

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1.5">
      <span id={id} className="font-medium">
        {label}
      </span>
      <div className="field flex items-center justify-between px-0">
        {button(-1, "меньше")}
        <output className="min-w-6 text-center text-lg font-semibold tabular-nums">{value}</output>
        {button(1, "больше")}
      </div>
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
