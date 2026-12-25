import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { PageHead } from "@/components/ui/page-head";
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
      <PageHead
        title={formatToday(new Date())}
        hint={`${hotel.name}, ${hotel.city}. Здесь всё, что нужно сделать за день.`}
      >
        <Link href="/bookings/new" className={`${buttonClass()} lg:hidden`}>
          <Icon name="plus" />
          Новая бронь
        </Link>
      </PageHead>
      <KeyRack rooms={rooms} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">Должны заехать: {arrivals.length}</h2>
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
          <h2 className="text-xl font-bold">Должны выехать: {departures.length}</h2>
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
          <h2 className="text-xl font-bold">Убрать: {dirty.length}</h2>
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
            <h2 className="text-xl font-bold">С долгом: {debtors.length}</h2>
            <BookingList bookings={debtors} />
          </section>
        )}
      </div>
    </div>
  );
}
