import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPhone } from "@/lib/format/phone";
import { getToday } from "@/lib/dates";
import { formatMoment } from "@/lib/format/date";
import { auditNames } from "@/modules/audit/actions-list";
import { Changes } from "@/modules/audit/components/changes";
import { listAudit } from "@/modules/audit/server/audit";
import { requireUser } from "@/modules/auth/server/current-user";
import { BillPanel } from "@/modules/billing/components/bill-panel";
import { getBill } from "@/modules/billing/server/bill";
import { listServices } from "@/modules/billing/server/catalog";
import { StatusBadge } from "@/modules/bookings/components/status-badge";
import { StayPanel } from "@/modules/bookings/components/stay-panel";
import { uuidSchema } from "@/modules/bookings/schemas";
import { getBooking } from "@/modules/bookings/server/bookings";
import { readNights } from "@/modules/bookings/server/stay";

export const metadata: Metadata = { title: "Бронь" };

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  const { hotel, role } = await requireUser();
  const isAdmin = role === "admin";
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const [booking, nights, bill, services, history] = await Promise.all([
    getBooking(hotel.id, id),
    readNights(hotel.id, id),
    getBill(hotel.id, id),
    listServices(hotel.id),
    listAudit(hotel.id, { entityId: id }),
  ]);
  if (!booking || !bill) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-muted">Бронь {booking.number}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{booking.guestName}</h1>
          <StatusBadge status={booking.status} />
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <StayPanel
          booking={booking}
          nights={nights}
          today={getToday()}
          isAdmin={isAdmin}
        />
        <BillPanel
          bookingId={id}
          status={booking.status}
          bill={bill}
          nights={nights}
          services={services}
          isAdmin={isAdmin}
        />
        <section className="panel">
          <h2 className="text-lg font-semibold">Гость</h2>
          <a
            href={`tel:${booking.phone}`}
            className="mr-6 inline-flex min-h-11 items-center underline"
          >
            {formatPhone(booking.phone)}
          </a>
          <Link
            href={`/guests/${booking.guestId}`}
            className="inline-flex min-h-11 items-center underline"
          >
            Карточка и все проживания
          </Link>
        </section>
        <section className="panel">
          <h2 className="text-lg font-semibold">История брони</h2>
          {history.lines.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-3 border-l-2 border-border pl-4">
              {history.lines.map((line) => (
                <li key={line.id}>
                  {auditNames[line.action]}
                  <Changes line={line} />
                  <span className="block text-sm text-muted">
                    {formatMoment(line.at)}, {line.userName}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">Изменений ещё не было.</p>
          )}
        </section>
      </div>
    </div>
  );
}
