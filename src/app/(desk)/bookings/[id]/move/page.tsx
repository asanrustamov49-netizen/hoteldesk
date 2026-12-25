import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { getToday } from "@/lib/dates";
import { requireUser } from "@/modules/auth/server/current-user";
import { changeRoom } from "@/modules/bookings/actions";
import { RoomChoice } from "@/modules/bookings/components/room-choice";
import { findCurrent } from "@/modules/bookings/nights";
import { uuidSchema } from "@/modules/bookings/schemas";
import { getBooking } from "@/modules/bookings/server/bookings";
import { findFreeRooms } from "@/modules/bookings/server/periods";
import { readNights } from "@/modules/bookings/server/stay";

export const metadata: Metadata = { title: "Переселить гостя" };

export default async function MovePage({ params }: PageProps<"/bookings/[id]/move">) {
  const { hotel } = await requireUser();
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const booking = (await getBooking(hotel.id, id)) ?? notFound();
  const today = getToday();
  const current = findCurrent(await readNights(hotel.id, id), today);
  if (booking.status !== "checked_in" || current.to <= today) {
    redirect(`/bookings/${id}`);
  }

  const stay = { from: today, to: current.to, people: booking.people };
  const free = await findFreeRooms(hotel.id, stay);
  const rooms = free.map((room) =>
    room.typeName === booking.typeName ? { ...room, price: current.price } : room,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/bookings/${id}`}
          className="inline-flex min-h-11 items-center text-muted underline"
        >
          Бронь {booking.number}
        </Link>
        <h1 className="text-3xl font-bold">Переселить: {booking.guestName}</h1>
        <p className="text-muted">
          Сейчас в номере {current.room}. Прошедшие ночи останутся за ним, а номер
          попадёт в уборку.
        </p>
      </div>
      {rooms.length > 0 ? (
        <div className="panel">
          <ActionForm action={changeRoom} submit="Переселить">
            <input type="hidden" name="id" value={id} />
            <RoomChoice rooms={rooms} stay={stay} />
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">Свободных номеров до конца проживания нет.</p>
      )}
    </div>
  );
}
