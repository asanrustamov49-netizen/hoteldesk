import Form from "next/form";
import type { ReactNode } from "react";
import { DateField } from "@/components/ui/date-field";
import { Stepper } from "@/components/ui/stepper";
import type { StaySearchInput } from "../search";

/** Номера ниже обновляются сразу после выбора: дата уходит в адрес страницы. */
export function StaySearch({
  action,
  stay,
  min,
  error,
  children,
  end,
}: {
  action: string;
  stay: StaySearchInput;
  min: string;
  error?: string;
  /** Скрытые поля, которые нужно сохранить в адресе. */
  children?: ReactNode;
  /** Кнопка в конце строки. */
  end?: ReactNode;
}) {
  return (
    <Form
      key={Object.values(stay).join()}
      action={action}
      replace
      scroll={false}
      className="panel flex flex-col gap-3"
    >
      {children}
      <div className={`grid grid-cols-2 items-end gap-3 sm:grid-cols-3 sm:gap-4 ${end ? "lg:grid-cols-[1fr_1fr_1fr_auto]" : ""}`}>
        <DateField label="Заезд" name="from" min={min} defaultValue={stay.from} auto />
        <DateField label="Выезд" name="to" min={min} defaultValue={stay.to} auto />
        <div className="max-sm:col-span-2">
          <Stepper label="Гостей" name="people" max={20} defaultValue={stay.people} auto />
        </div>
        {end}
      </div>
      <p role="alert" className="font-medium text-danger empty:hidden">
        {error}
      </p>
    </Form>
  );
}
