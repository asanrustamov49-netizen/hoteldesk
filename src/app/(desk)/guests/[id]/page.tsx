import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { buttonClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { countNights } from "@/lib/dates";
import { requireUser } from "@/modules/auth/server/current-user";
import { BookingList } from "@/modules/bookings/components/booking-list";
import { uuidSchema } from "@/modules/bookings/schemas";
import { listGuestBookings } from "@/modules/bookings/server/bookings";
import { saveGuest } from "@/modules/guests/actions";
import { getGuest } from "@/modules/guests/server/guests";

export const metadata: Metadata = { title: "Гость" };

export default async function GuestPage({ params }: PageProps<"/guests/[id]">) {
  const { hotel } = await requireUser();
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const [guest, bookings] = await Promise.all([
    getGuest(hotel.id, id),
    listGuestBookings(hotel.id, id),
  ]);
  if (!guest) notFound();
  const nights = bookings
    .filter((line) => line.status === "checked_out")
    .reduce((sum, line) => sum + countNights(line.from, line.to), 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{guest.name}</h1>
          <p className="text-muted">
            Проживаний: {guest.stays}, завершённых ночей: {nights}
          </p>
        </div>
        <Link href={`/bookings/new?guest=${id}`} className={buttonClass()}>
          Новая бронь
        </Link>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Брони</h2>
          {bookings.length > 0 ? (
            <BookingList bookings={bookings} />
          ) : (
            <p className="text-muted">Броней пока нет.</p>
          )}
        </section>
        <section className="panel flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Карточка</h2>
          <ActionForm action={saveGuest} submit="Сохранить" look="outline">
            <input type="hidden" name="id" value={id} />
            <TextField label="Имя" name="name" defaultValue={guest.name} maxLength={100} />
            <TextField label="Телефон" name="phone" type="tel" defaultValue={guest.phone} />
            <TextField
              label="Заметка, необязательно"
              name="note"
              defaultValue={guest.note ?? ""}
              maxLength={500}
            />
          </ActionForm>
        </section>
      </div>
    </div>
  );
}
