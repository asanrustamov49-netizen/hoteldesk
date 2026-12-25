import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { PageHead } from "@/components/ui/page-head";
import { Tile, type Tone } from "@/components/ui/tile";
import { getToday } from "@/lib/dates";
import { formatToday } from "@/lib/format/date";
import { requireUser } from "@/modules/auth/server/current-user";
import { QuickCheckIn, QuickCheckOut } from "@/modules/bookings/components/check-forms";
import { BookingList } from "@/modules/bookings/components/booking-list";
import { listDayMoves, listDebtors } from "@/modules/bookings/server/bookings";
import { CleanButton } from "@/modules/rooms/components/clean-button";
import { KeyRack } from "@/modules/rooms/components/key-rack";
import { countRequests, listNotices } from "@/modules/desk/server/notices";
import { listRooms } from "@/modules/rooms/server/rooms";

export const metadata: Metadata = { title: "Сегодня" };

function Title({ icon, tone, children }: { icon: IconName; tone: Tone; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-bold">
      <Tile icon={icon} tone={tone} />
      <span>{children}</span>
    </h2>
  );
}

export default async function TodayPage() {
  const { hotel } = await requireUser();
  const today = getToday();
  const [rooms, { arrivals, departures }, debtors, notices] = await Promise.all([
    listRooms(hotel.id),
    listDayMoves(hotel.id, today),
    listDebtors(hotel.id),
    listNotices(hotel.id),
  ]);
  const requests = countRequests(notices);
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
      {requests > 0 && (
        <Link
          href="/requests"
          className="flex min-h-14 items-center gap-3 rounded-panel bg-brass px-5 py-3 text-lg font-semibold text-foreground hover:underline"
        >
          <Icon name="requests" className="size-6" />
          <span className="flex-1">Новые заявки с сайта: {requests}</span>
          Ответить
          <Icon name="next" />
        </Link>
      )}
      <KeyRack rooms={rooms} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="flex flex-col gap-3">
          <Title icon="enter" tone="lake">Должны заехать: {arrivals.length}</Title>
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
          <Title icon="exit" tone="sun">Должны выехать: {departures.length}</Title>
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
          <Title icon="clean" tone="leaf">Убрать: {dirty.length}</Title>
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
            <Title icon="wallet" tone="coral">С долгом: {debtors.length}</Title>
            <BookingList bookings={debtors} />
          </section>
        )}
      </div>
    </div>
  );
}
