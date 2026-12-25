import type { Metadata } from "next";
import { ActionForm } from "@/components/shared/action-form";
import { TextField } from "@/components/ui/text-field";
import { addDays, getToday } from "@/lib/dates";
import { requireUser } from "@/modules/auth/server/current-user";
import { addBooking } from "@/modules/bookings/actions";
import { RequestKey } from "@/components/shared/request-key";
import { RoomChoice } from "@/modules/bookings/components/room-choice";
import { StaySearch } from "@/modules/bookings/components/stay-search";
import { uuidSchema } from "@/modules/bookings/schemas";
import { readSearch } from "@/modules/bookings/search";
import { findFreeRooms } from "@/modules/bookings/server/periods";
import { GuestPicker } from "@/modules/guests/components/guest-picker";
import { listTypes } from "@/modules/rooms/server/rooms";
import { getGuest } from "@/modules/guests/server/guests";

export const metadata: Metadata = { title: "Новая бронь" };

export default async function NewBookingPage({
  searchParams,
}: PageProps<"/bookings/new">) {
  const { hotel } = await requireUser();
  const params = await searchParams;
  const today = getToday();
  const { stay, error } = readSearch(params, {
    from: today,
    to: addDays(today, 1),
    people: 1,
  });
  const guestId = uuidSchema.safeParse(params.guest).data;
  const typeId = uuidSchema.safeParse(params.type).data;
  const [free, types, guest] = await Promise.all([
    findFreeRooms(hotel.id, stay),
    listTypes(hotel.id),
    guestId ? getGuest(hotel.id, guestId) : null,
  ]);
  const type = types.find(({ id }) => id === typeId);
  const rooms = type ? free.filter(({ typeName }) => typeName === type.name) : free;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Новая бронь</h1>
      <StaySearch
        action="/bookings/new"
        stay={stay}
        min={today}
        error={error}
        guestId={guest?.id}
        types={types}
        typeId={type?.id}
      />
      {rooms.length > 0 ? (
        <div className="panel">
          <ActionForm action={addBooking} submit="Забронировать" className="flex flex-col gap-6">
            <RequestKey />
            <RoomChoice
              rooms={rooms}
              stay={stay}
              chosenId={uuidSchema.safeParse(params.room).data}
            />
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Гость</h2>
              <GuestPicker
                initial={guest && { id: guest.id, name: guest.name, phone: guest.phone }}
              />
            </section>
            <TextField
              label="Комментарий, необязательно"
              name="comment"
              autoComplete="off"
              maxLength={500}
            />
            {stay.from === today && (
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" name="checkIn" value="yes" className="size-5 accent-cherry" />
                Гость уже здесь, заселить сразу
              </label>
            )}
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">
          На эти даты нет подходящих свободных номеров. Измените даты или
          категорию либо разделите группу на несколько броней.
        </p>
      )}
    </div>
  );
}
