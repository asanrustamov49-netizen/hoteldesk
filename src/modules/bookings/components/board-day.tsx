import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { addDays } from "@/lib/dates";
import type { Room, RoomType } from "@/modules/rooms/server/rooms";
import type { BoardBar } from "../server/board";
import { barLooks, barNames, DayName } from "./board-grid";

const eventOf = (bar: BoardBar, day: string) => {
  if (bar.status === "repair") return "ремонт";
  if (bar.to === day) return bar.status === "checked_out" ? "выехал" : "выезд";
  return bar.from === day && bar.status === "booked" ? "заезд" : barNames[bar.status];
};

/** Шахматка на телефоне: один день списком. */
export function BoardDay({
  day,
  days,
  today,
  types,
  rooms,
  bars,
  hrefOf,
}: {
  day: string;
  days: string[];
  today: string;
  types: RoomType[];
  rooms: Room[];
  bars: BoardBar[];
  hrefOf: (day: string) => string;
}) {
  return (
    <div className="flex flex-col gap-4 md:hidden">
      <nav aria-label="День" className="grid grid-cols-7 gap-1">
        {days.map((date) => (
          <Link
            key={date}
            href={hrefOf(date)}
            aria-current={date === day ? "date" : undefined}
            className="rounded-control border border-border bg-surface py-1.5 text-center leading-tight aria-[current]:border-cherry aria-[current]:bg-cherry aria-[current]:text-white [&>span:last-child]:text-[0.65rem]"
          >
            <DayName date={date} today={today} />
          </Link>
        ))}
      </nav>
      {types.map((type) => (
        <section key={type.id} className="panel py-3">
          <h2 className="font-semibold">{type.name}</h2>
          <ul className="divide-y divide-border">
            {rooms
              .filter((room) => room.typeId === type.id)
              .map((room) => {
                const here = bars.filter(
                  (bar) => bar.roomId === room.id && bar.from <= day && bar.to >= day,
                );
                const isTaken = here.some(
                  (bar) => bar.to > day && bar.status !== "checked_out",
                );
                return (
                  <li key={room.id} className="flex items-center gap-3 py-2">
                    <span className="w-12 shrink-0 truncate font-bold">{room.name}</span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      {here.map((bar) => {
                        const text = `${bar.title}, ${eventOf(bar, day)}`;
                        const look = `truncate rounded-lg px-2.5 py-2.5 text-sm font-semibold ${barLooks[bar.status]}`;
                        return bar.bookingId ? (
                          <Link key={bar.id} href={`/bookings/${bar.bookingId}`} className={look}>
                            {text}
                          </Link>
                        ) : (
                          <span key={bar.id} className={look}>
                            {text}
                          </span>
                        );
                      })}
                      {!isTaken && <span className="text-sm text-muted">Свободен</span>}
                    </div>
                    {!isTaken && day >= today && (
                      <Link
                        href={`/bookings/new?from=${day}&to=${addDays(day, 1)}&room=${room.id}`}
                        prefetch={false}
                        className={buttonClass("outline")}
                      >
                        Бронь
                      </Link>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
