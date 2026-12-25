import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { addDays, getToday } from "@/lib/dates";
import { formatDay } from "@/lib/format/stay";
import { requireUser } from "@/modules/auth/server/current-user";
import { prolongStay } from "@/modules/bookings/actions";
import { RoomChoice } from "@/modules/bookings/components/room-choice";
import { uuidSchema } from "@/modules/bookings/schemas";
import { readSearch } from "@/modules/bookings/search";
import { getBooking } from "@/modules/bookings/server/bookings";
import { findFreeRooms } from "@/modules/bookings/server/periods";
import { readNights } from "@/modules/bookings/server/stay";

export const metadata: Metadata = { title: "Продлить проживание" };

export default async function ExtendPage({
  params,
  searchParams,
}: PageProps<"/bookings/[id]/extend">) {
  const { hotel } = await requireUser();
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const booking = (await getBooking(hotel.id, id)) ?? notFound();
  if (booking.status !== "checked_in") redirect(`/bookings/${id}`);

  const today = getToday();
  const from = booking.to;
  const first = addDays(from < today ? today : from, 1);
  const { stay, error } = readSearch(
    { to: (await searchParams).to },
    { from, to: first, people: booking.people },
  );
  const [free, nights] = await Promise.all([
    findFreeRooms(hotel.id, stay, id),
    readNights(hotel.id, id),
  ]);
  const last = nights.at(-1)!;
  const rooms = free
    .map((room) =>
      room.typeName === booking.typeName ? { ...room, price: last.price } : room,
    )
    .sort((a, b) => Number(b.id === last.roomId) - Number(a.id === last.roomId));
  const canStay = rooms[0]?.id === last.roomId;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/bookings/${id}`}
          className="inline-flex min-h-11 items-center text-muted underline"
        >
          Бронь {booking.number}
        </Link>
        <h1 className="text-3xl font-bold">Продлить: {booking.guestName}</h1>
        <p className="text-muted">
          Номер {last.room}, выезд сейчас {formatDay(from)}
        </p>
      </div>
      <Form
        action={`/bookings/${id}/extend`}
        className="panel flex flex-wrap items-end gap-4"
      >
        <TextField
          label="Новая дата выезда"
          name="to"
          type="date"
          min={first}
          defaultValue={stay.to}
          error={error}
          required
        />
        <Button look="outline">Показать номера</Button>
      </Form>
      {!canStay && (
        <p>Номер {last.room} на эти ночи занят. Гость может перейти в другой.</p>
      )}
      {rooms.length > 0 ? (
        <div className="panel">
          <ActionForm action={prolongStay} submit="Продлить">
            <input type="hidden" name="id" value={id} />
            <RoomChoice
              key={stay.to}
              rooms={rooms}
              stay={stay}
              chosenId={canStay ? last.roomId : undefined}
            />
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">Свободных номеров на эти ночи нет.</p>
      )}
    </div>
  );
}
