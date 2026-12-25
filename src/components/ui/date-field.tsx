"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { addDays, getToday } from "@/lib/dates";
import { Icon } from "./icon";

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("ru", { timeZone: "UTC", ...options });
  return (date: string) => formatter.format(Date.parse(date));
};
const shortName = format({ weekday: "short", day: "numeric", month: "long" });
const fullName = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const monthName = format({ month: "long", year: "numeric" });
const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const steps: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/** Дни месяца и пустые места до первого понедельника. */
function readMonth(date: string) {
  const first = `${date.slice(0, 7)}-01`;
  const count = new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7), 0)).getUTCDate();
  return {
    gap: (new Date(first).getUTCDay() + 6) % 7,
    days: Array.from({ length: count }, (_, index) => addDays(first, index)),
  };
}

function shiftMonth(date: string, step: number) {
  const next = new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1 + step, 1));
  return next.toISOString().slice(0, 10);
}

/** Календарь вместо браузерного: одинаковый на всех устройствах. */
export function DateField({
  label,
  name,
  defaultValue = "",
  min = "",
  empty,
  error,
  auto,
  onPick,
}: {
  label: string;
  name?: string;
  defaultValue?: string;
  min?: string;
  /** Подпись пустого значения; без неё дата обязательна. */
  empty?: string;
  error?: string;
  /** Форма отправляется сразу после выбора. */
  auto?: boolean;
  onPick?: (date: string) => void;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const today = getToday();
  const [value, setValue] = useState(defaultValue);
  const [cursor, setCursor] = useState(defaultValue || today);
  const [isOpen, setIsOpen] = useState(false);
  const wantsFocus = useRef(false);

  useEffect(() => {
    if (!wantsFocus.current) return;
    wantsFocus.current = false;
    focusDay(cursor);
  }, [cursor]);

  function focusDay(date: string) {
    popup.current?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus();
  }

  function open() {
    const { left, top, bottom } = button.current!.getBoundingClientRect();
    const { style } = popup.current!;
    const [width, height] = [336, 420];
    style.left = `${Math.max(8, Math.min(left, innerWidth - width - 8))}px`;
    style.top = `${bottom + height < innerHeight ? bottom + 6 : Math.max(8, Math.min(top - height, innerHeight - height - 8))}px`;
    const start = value || (min > today ? min : today);
    // Сразу, а не после события открытия: иначе быстрая стрелка потеряется.
    flushSync(() => {
      setCursor(start);
      setIsOpen(true);
    });
    popup.current!.showPopover();
    focusDay(start);
  }

  function pick(date: string) {
    flushSync(() => setValue(date));
    popup.current!.hidePopover();
    onPick?.(date);
    if (auto) button.current!.form?.requestSubmit();
  }

  function move(event: KeyboardEvent) {
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const next = addDays(cursor, step);
    if (next < min) return;
    wantsFocus.current = true;
    setCursor(next);
  }

  const month = readMonth(cursor);
  const arrow = "grid size-11 place-items-center rounded-full text-cherry hover:bg-tint disabled:opacity-30";

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span id={id} className="font-medium">
        {label}
      </span>
      <button
        ref={button}
        id={`${id}-button`}
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id} ${id}-button`}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={open}
        className={`field flex max-sm:px-3 w-full items-center justify-between gap-2 text-left whitespace-nowrap ${error ? "border-danger" : ""}`}
      >
        {value ? shortName(value) : (empty ?? "Выберите дату")}
        <Icon name="calendar" className="size-5 text-cherry max-sm:hidden" />
      </button>
      {name && <input type="hidden" name={name} value={value} />}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div
        ref={popup}
        popover="auto"
        role="dialog"
        aria-label={`${label}: календарь`}
        className="popup w-[21rem] max-w-[calc(100vw-1rem)]"
        onToggle={(event) => setIsOpen(event.newState === "open")}
      >
        {isOpen && (
          <>
            <div className="mb-1 flex items-center justify-between">
              <button
                type="button"
                aria-label="Прошлый месяц"
                disabled={cursor.slice(0, 7) <= min.slice(0, 7)}
                onClick={() => setCursor(shiftMonth(cursor, -1))}
                className={arrow}
              >
                <Icon name="back" />
              </button>
              <p aria-live="polite" className="font-semibold first-letter:uppercase">
                {monthName(cursor)}
              </p>
              <button
                type="button"
                aria-label="Следующий месяц"
                onClick={() => setCursor(shiftMonth(cursor, 1))}
                className={arrow}
              >
                <Icon name="next" />
              </button>
            </div>
            <div onKeyDown={move} className="grid grid-cols-7 justify-items-center">
              {weekdays.map((day) => (
                <span key={day} aria-hidden="true" className="py-1 text-sm text-muted">
                  {day}
                </span>
              ))}
              {month.days.map((date, index) => (
                <button
                  key={date}
                  type="button"
                  data-date={date}
                  disabled={date < min}
                  tabIndex={date === cursor ? 0 : -1}
                  aria-label={fullName(date)}
                  aria-pressed={date === value}
                  onClick={() => pick(date)}
                  style={index === 0 ? { gridColumnStart: month.gap + 1 } : undefined}
                  className={`grid size-11 place-items-center rounded-full tabular-nums hover:bg-tint disabled:bg-transparent disabled:text-border-strong disabled:opacity-60 aria-pressed:bg-cherry aria-pressed:font-bold aria-pressed:text-white ${date === today ? "font-bold text-cherry ring-2 ring-inset ring-cherry" : ""}`}
                >
                  {Number(date.slice(8))}
                </button>
              ))}
            </div>
            {empty && value && (
              <button
                type="button"
                onClick={() => pick("")}
                className="mt-1 min-h-11 w-full rounded-xl font-semibold text-cherry hover:bg-tint"
              >
                {empty}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
