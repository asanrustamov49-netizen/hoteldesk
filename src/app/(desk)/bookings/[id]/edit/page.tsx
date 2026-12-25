import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { getToday } from "@/lib/dates";
import { requireUser } from "@/modules/auth/server/current-user";
import { editBooking } from "@/modules/bookings/actions";
import { RoomChoice } from "@/modules/bookings/components/room-choice";
import { StaySearch } from "@/modules/bookings/components/stay-search";
import { uuidSchema } from "@/modules/bookings/schemas";
import { readSearch } from "@/modules/bookings/search";
import { getBooking } from "@/modules/bookings/server/bookings";
import { findFreeRooms } from "@/modules/bookings/server/periods";

export const metadata: Metadata = { title: "Изменить бронь" };

export default async function EditBookingPage({
  params,
  searchParams,
}: PageProps<"/bookings/[id]/edit">) {
  const { hotel } = await requireUser();
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const booking = (await getBooking(hotel.id, id)) ?? notFound();
  if (booking.status !== "booked") redirect(`/bookings/${id}`);

  const { stay, error } = readSearch(await searchParams, {
    from: booking.from,
    to: booking.to,
    people: booking.people,
  });
  const free = await findFreeRooms(hotel.id, stay, id);
  // В той же категории остаётся цена, о которой договорились с гостем.
  const rooms = free.map((room) =>
    room.typeName === booking.typeName ? { ...room, price: booking.price } : room,
  );
  const today = getToday();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/bookings/${id}`}
          className="inline-flex min-h-11 items-center text-muted underline"
        >
          Бронь {booking.number}
        </Link>
        <h1 className="text-3xl font-bold">Изменить бронь: {booking.guestName}</h1>
      </div>
      <StaySearch
        action={`/bookings/${id}/edit`}
        stay={stay}
        min={booking.from < today ? booking.from : today}
        error={error}
      />
      {rooms.length > 0 ? (
        <div className="panel">
          <ActionForm action={editBooking} submit="Сохранить изменения">
            <input type="hidden" name="id" value={id} />
            <RoomChoice rooms={rooms} stay={stay} chosenId={booking.roomId} />
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">На эти даты подходящих свободных номеров нет.</p>
      )}
    </div>
  );
}
