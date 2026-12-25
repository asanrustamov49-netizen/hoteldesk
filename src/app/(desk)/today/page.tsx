import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { getToday } from "@/lib/dates";
import { formatToday } from "@/lib/format/date";
import { requireUser } from "@/modules/auth/server/current-user";
import { QuickCheckIn, QuickCheckOut } from "@/modules/bookings/components/check-forms";
import { BookingList } from "@/modules/bookings/components/booking-list";
import { listDayMoves, listDebtors } from "@/modules/bookings/server/bookings";
import { CleanButton } from "@/modules/rooms/components/clean-button";
import { KeyRack } from "@/modules/rooms/components/key-rack";
import { listRooms } from "@/modules/rooms/server/rooms";

export const metadata: Metadata = { title: "Сегодня" };

export default async function TodayPage() {
  const { hotel } = await requireUser();
  const today = getToday();
  const [rooms, { arrivals, departures }, debtors] = await Promise.all([
    listRooms(hotel.id),
    listDayMoves(hotel.id, today),
    listDebtors(hotel.id),
  ]);
  // Пока гость не ушёл, убирать рано.
  const dirty = rooms.filter((room) => room.state === "dirty");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{formatToday(new Date())}</h1>
          <p className="text-muted">
            {hotel.name}, {hotel.city}
          </p>
        </div>
        <Link href="/bookings/new" className={buttonClass()}>
          Новая бронь
        </Link>
      </div>
      <KeyRack rooms={rooms} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Должны заехать: {arrivals.length}</h2>
          {arrivals.length > 0 ? (
            <BookingList
              bookings={arrivals}
              action={(line) => <QuickCheckIn id={line.id} />}
            />
          ) : (
            <p className="text-muted">Сегодня заездов нет.</p>
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Должны выехать: {departures.length}</h2>
          {departures.length > 0 ? (
            <BookingList
              bookings={departures}
              action={(line) => <QuickCheckOut line={line} today={today} />}
            />
          ) : (
            <p className="text-muted">Сегодня выездов нет.</p>
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Убрать: {dirty.length}</h2>
          {dirty.length > 0 ? (
            <ul className="panel divide-y divide-border py-1">
              {dirty.map((room) => (
                <li key={room.id} className="flex items-center justify-between py-3">
                  <span className="font-semibold">Номер {room.name}</span>
                  <CleanButton id={room.id} isClean={false} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Все номера убраны.</p>
          )}
        </section>
        {debtors.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">С долгом: {debtors.length}</h2>
            <BookingList bookings={debtors} />
          </section>
        )}
      </div>
    </div>
  );
}
