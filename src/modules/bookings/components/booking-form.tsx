"use client";

import { useState, useTransition } from "react";
import { ActionForm } from "@/components/shared/action-form";
import { RequestKey } from "@/components/shared/request-key";
import { DateField } from "@/components/ui/date-field";
import { SelectField } from "@/components/ui/select-field";
import { Stepper } from "@/components/ui/stepper";
import { TextField } from "@/components/ui/text-field";
import { addDays } from "@/lib/dates";
import { GuestPicker } from "@/modules/guests/components/guest-picker";
import { addBooking, startBooking } from "../actions";
import type { BookingStart } from "../server/start";
import { RoomChoice } from "./room-choice";

/** Три шага: когда, какой номер, кто. Номера обновляются сами. */
export function BookingForm({ initial }: { initial: BookingStart }) {
  const [start, setStart] = useState(initial);
  const [asked, setAsked] = useState({
    from: initial.stay.from,
    to: initial.stay.to,
    people: String(initial.stay.people),
    type: initial.typeId,
  });
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const { stay, rooms } = start;

  function ask(change: Partial<typeof asked>) {
    const next = { ...asked, ...change };
    if (next.to <= next.from) next.to = addDays(next.from, 1);
    setAsked(next);
    startTransition(async () => {
      const found = await startBooking(next).catch(() => null);
      startTransition(() => {
        setFailed(!found);
        if (found) setStart(found);
      });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">1. Когда и сколько гостей</h3>
        <div className="grid grid-cols-2 gap-4">
          <DateField
            label="Заезд"
            defaultValue={asked.from}
            min={start.today}
            onPick={(from) => ask({ from })}
          />
          <DateField
            // Заезд перенесли за выезд — выезд сдвигается следом.
            key={asked.to}
            label="Выезд"
            defaultValue={asked.to}
            min={addDays(asked.from, 1)}
            onPick={(to) => ask({ to })}
          />
          <Stepper
            label="Гостей"
            max={20}
            defaultValue={Number(asked.people)}
            onPick={(people) => ask({ people: String(people) })}
          />
          <SelectField
            label="Категория"
            defaultValue={asked.type}
            options={[["", "Любая"], ...start.types.map(({ id, name }) => [id, name] as const)]}
            onChange={(event) => ask({ type: event.target.value })}
          />
        </div>
        <p role="alert" className="font-medium text-danger empty:hidden">
          {failed ? "Не удалось загрузить номера. Попробуйте ещё раз." : start.error}
        </p>
      </section>
      <ActionForm action={addBooking} submit="Забронировать" className="flex flex-col gap-6">
        <RequestKey />
        <div aria-busy={pending} className={pending ? "opacity-50" : ""}>
          {rooms.length > 0 ? (
            <RoomChoice
              key={`${stay.from}${stay.to}${stay.people}${start.typeId}`}
              title="2. Номер"
              rooms={rooms}
              stay={stay}
              chosenId={start.roomId ?? initial.roomId}
            />
          ) : (
            <p className="rounded-xl bg-canvas p-4">
              На эти даты нет подходящих номеров. Измените даты или категорию либо
              разделите группу на несколько броней.
            </p>
          )}
        </div>
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">3. Гость</h3>
          <GuestPicker initial={start.guest ?? initial.guest} />
          <TextField
            label="Комментарий, необязательно"
            name="comment"
            autoComplete="off"
            maxLength={500}
          />
          {stay.from === start.today && (
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-medium">
              Гость уже здесь, заселить сразу
              <input type="checkbox" name="checkIn" value="yes" />
            </label>
          )}
        </section>
      </ActionForm>
    </div>
  );
}
