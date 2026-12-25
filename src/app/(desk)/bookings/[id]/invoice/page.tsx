import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPhone } from "@/lib/format/phone";
import { PrintButton } from "@/components/shared/print-button";
import { getToday } from "@/lib/dates";
import { formatDay } from "@/lib/format/stay";
import { requireUser } from "@/modules/auth/server/current-user";
import { BillTable } from "@/modules/billing/components/bill-table";
import { getBill } from "@/modules/billing/server/bill";
import { uuidSchema } from "@/modules/bookings/schemas";
import { getBooking } from "@/modules/bookings/server/bookings";
import { readNights } from "@/modules/bookings/server/stay";
import { getHotel } from "@/modules/settings/server/hotel";

export const metadata: Metadata = { title: "Счёт" };

export default async function InvoicePage({ params }: PageProps<"/bookings/[id]/invoice">) {
  const { hotel } = await requireUser();
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const [booking, bill, nights, info] = await Promise.all([
    getBooking(hotel.id, id),
    getBill(hotel.id, id),
    readNights(hotel.id, id),
    getHotel(hotel.id),
  ]);
  if (!booking || !bill) notFound();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={`/bookings/${id}`} className="inline-flex min-h-11 items-center underline">
          Вернуться к брони
        </Link>
        <PrintButton />
      </div>
      <article className="panel flex flex-col gap-5 p-8 print:border-0 print:p-0">
        <header>
          <p className="text-xl font-bold">{info.name}</p>
          <p className="text-muted">
            {info.city}, {info.address}
            {info.phone && `, ${formatPhone(info.phone)}`}
          </p>
        </header>
        <div>
          <h1 className="text-2xl font-bold">Счёт по брони {booking.number}</h1>
          <p>Гость: {booking.guestName}</p>
          <p>
            Проживание: {formatDay(booking.from)} – {formatDay(booking.to)}
          </p>
        </div>
        <BillTable
          bill={bill}
          nights={nights}
          isClosed={booking.status === "cancelled" || booking.status === "no_show"}
        />
        <p className="text-sm text-muted">
          Составлен {formatDay(getToday())}. Не фискальный документ.
        </p>
      </article>
    </div>
  );
}
