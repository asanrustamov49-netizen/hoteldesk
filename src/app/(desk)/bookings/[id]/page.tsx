import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { buttonClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { formatMoment } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights, formatPeople } from "@/lib/format/stay";
import { auditNames } from "@/modules/audit/actions-list";
import { listAudit } from "@/modules/audit/server/audit";
import { requireUser } from "@/modules/auth/server/current-user";
import { dropBooking } from "@/modules/bookings/actions";
import { StatusBadge } from "@/modules/bookings/components/status-badge";
import { uuidSchema } from "@/modules/bookings/schemas";
import { getBooking } from "@/modules/bookings/server/bookings";

export const metadata: Metadata = { title: "Бронь" };

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  const { hotel } = await requireUser();
  const id = uuidSchema.safeParse((await params).id).data ?? notFound();
  const [booking, history] = await Promise.all([
    getBooking(hotel.id, id),
    listAudit(hotel.id, id),
  ]);
  if (!booking) notFound();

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
        <section className="panel flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Проживание</h2>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-muted">Заезд</dt>
              <dd className="text-lg font-semibold">{formatDay(booking.from)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Выезд</dt>
              <dd className="text-lg font-semibold">{formatDay(booking.to)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Номер</dt>
              <dd className="font-semibold">
                {booking.room}, {booking.typeName}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Гостей</dt>
              <dd className="font-semibold">{formatPeople(booking.people)}</dd>
            </div>
          </dl>
          <p className="flex flex-wrap justify-between gap-2 rounded-control bg-canvas px-4 py-3">
            <span>
              {formatNights(booking.from, booking.to)}, {formatMoney(booking.price)} за
              ночь
            </span>
            <b className="tabular-nums">{formatMoney(booking.total)}</b>
          </p>
          {booking.comment && <p>Комментарий: {booking.comment}</p>}
          {booking.cancelReason && <p>Причина отмены: {booking.cancelReason}</p>}
          {booking.status === "booked" && (
            <>
              <Link
                href={`/bookings/${id}/edit`}
                className={`${buttonClass("outline")} self-start`}
              >
                Изменить даты или номер
              </Link>
              <details>
                <summary className="min-h-11 cursor-pointer content-center text-danger">
                  Отменить бронь
                </summary>
                <div className="pt-3">
                  <ActionForm action={dropBooking} submit="Отменить бронь" look="outline">
                    <input type="hidden" name="id" value={id} />
                    <p className="text-muted">
                      Номер освободится на эти даты. Вернуть бронь будет нельзя,
                      только создать новую.
                    </p>
                    <TextField label="Причина" name="reason" maxLength={200} />
                  </ActionForm>
                </div>
              </details>
            </>
          )}
        </section>
        <div className="flex flex-col gap-6">
          <section className="panel">
            <h2 className="text-lg font-semibold">Гость</h2>
            <a
              href={`tel:${booking.phone}`}
              className="inline-flex min-h-11 items-center underline"
            >
              {booking.phone}
            </a>
            <p>
              <Link
                href={`/guests/${booking.guestId}`}
                className="inline-flex min-h-11 items-center underline"
              >
                Карточка и все проживания
              </Link>
            </p>
          </section>
          <section className="panel">
            <h2 className="text-lg font-semibold">История брони</h2>
            {history.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-3 border-l-2 border-border pl-4">
                {history.map((line) => (
                  <li key={line.id}>
                    {auditNames[line.action]}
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
    </div>
  );
}
