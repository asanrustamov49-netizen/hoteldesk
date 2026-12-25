import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPhone } from "@/lib/format/phone";
import { ActionForm } from "@/components/shared/action-form";
import { buttonClass } from "@/components/ui/button";
import { ModalButton } from "@/components/ui/modal-button";
import { PageHead } from "@/components/ui/page-head";
import { PhoneField } from "@/components/ui/phone-field";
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
      <PageHead
        title={guest.name}
        hint={`Проживаний: ${guest.stays}, завершённых ночей: ${nights}`}
      >
        <ModalButton label="Изменить карточку" title="Карточка гостя">
          <ActionForm action={saveGuest} submit="Сохранить">
            <input type="hidden" name="id" value={id} />
            <TextField label="Имя" name="name" defaultValue={guest.name} maxLength={100} />
            <PhoneField label="Телефон" name="phone" defaultValue={formatPhone(guest.phone)} />
            <TextField
              label="Заметка, необязательно"
              name="note"
              defaultValue={guest.note ?? ""}
              maxLength={500}
            />
          </ActionForm>
        </ModalButton>
        <Link href={`/bookings/new?guest=${id}`} className={buttonClass()}>
          Новая бронь
        </Link>
      </PageHead>
      <p className="panel flex flex-wrap items-center gap-x-6">
        <a href={`tel:${guest.phone}`} className="inline-flex min-h-11 items-center font-semibold underline">
          {formatPhone(guest.phone)}
        </a>
        {guest.note && <span>{guest.note}</span>}
      </p>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Брони</h2>
          {bookings.length > 0 ? (
            <BookingList bookings={bookings} />
          ) : (
            <p className="text-muted">Броней пока нет.</p>
          )}
        </section>
    </div>
  );
}
