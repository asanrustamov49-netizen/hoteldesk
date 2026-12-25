"use client";

import { useId, useState, type ComponentProps, type FormEvent } from "react";
import { isForeign, maskPhone } from "@/lib/format/phone";

type PhoneFieldProps = Omit<
  ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "onInput"
> & {
  label: string;
  error?: string;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
};

/** Пишут только цифры, скобки и чёрточки встают сами. */
export function PhoneField({
  label,
  error,
  defaultValue,
  onChange,
  ...props
}: PhoneFieldProps) {
  const id = useId();
  const start = maskPhone(defaultValue ?? "");
  const [foreign, setForeign] = useState(isForeign(start));

  function arrange(event: FormEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const typed = input.value;
    const caret = input.selectionStart ?? typed.length;
    const masked = maskPhone(typed);
    if (masked !== typed) {
      input.value = masked;
      // Правят в середине — курсор остаётся после той же цифры.
      if (caret < typed.length) {
        let left = typed.slice(0, caret).replace(/\D/g, "").length;
        let place = 0;
        while (left > 0 && place < masked.length) if (/\d/.test(masked[place++])) left--;
        input.setSelectionRange(place, place);
      }
    }
    setForeign(isForeign(masked));
    onChange?.(masked);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div
        className={`field flex items-center gap-2 tabular-nums focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cherry ${error ? "border-danger" : ""}`}
      >
        {!foreign && (
          <span aria-hidden="true" className="font-medium text-muted">
            +996
          </span>
        )}
        <input
          id={id}
          type="tel"
          inputMode="tel"
          defaultValue={start}
          onInput={arrange}
          placeholder="(555)-12-34-56"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted"
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
