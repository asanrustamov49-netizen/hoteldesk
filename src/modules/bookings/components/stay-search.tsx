import Form from "next/form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { StaySearchInput } from "../search";

/** Даты и число гостей уходят в адрес страницы: личных данных в них нет. */
export function StaySearch({
  action,
  stay,
  min,
  error,
  guestId,
  types,
  typeId,
}: {
  action: string;
  stay: StaySearchInput;
  min: string;
  error?: string;
  guestId?: string;
  types?: { id: string; name: string }[];
  typeId?: string;
}) {
  return (
    <Form action={action} className="panel flex flex-col gap-3">
      <div className={`grid items-end gap-4 ${types ? "sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_8rem_auto]" : "sm:grid-cols-[1fr_1fr_8rem_auto]"}`}>
        <TextField
          label="Заезд"
          name="from"
          type="date"
          min={min}
          defaultValue={stay.from}
          required
        />
        <TextField
          label="Выезд"
          name="to"
          type="date"
          min={min}
          defaultValue={stay.to}
          required
        />
        {types && (
          <label className="flex flex-col gap-1.5 font-medium">
            Категория
            <select name="type" defaultValue={typeId ?? ""} className="field font-normal">
              <option value="">Любая</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <TextField
          label="Гостей"
          name="people"
          type="number"
          min={1}
          max={20}
          defaultValue={stay.people}
          required
        />
        {guestId && <input type="hidden" name="guest" value={guestId} />}
        <Button look="outline">Показать номера</Button>
      </div>
      <p role="alert" className="text-danger empty:hidden">
        {error}
      </p>
    </Form>
  );
}
