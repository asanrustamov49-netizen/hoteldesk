import Link from "next/link";
import { addDays } from "@/lib/dates";
import { formatMoney } from "@/lib/format/money";
import type { Room, RoomType } from "@/modules/rooms/server/rooms";
import type { BoardBar } from "../server/board";

export const barNames: Record<BoardBar["status"], string> = {
  booked: "бронь",
  checked_in: "живёт",
  checked_out: "выехал",
  repair: "ремонт",
  cancelled: "отменена",
  no_show: "не приехал",
};

export const barLooks: Record<BoardBar["status"], string> = {
  booked: "bg-cherry text-white hover:bg-cherry-deep",
  checked_in: "bg-brass text-foreground hover:bg-brass-deep",
  checked_out: "bg-[#d3cbcf] text-foreground",
  repair:
    "bg-[repeating-linear-gradient(45deg,#e6dfe2_0_6px,#f7f4f5_6px_12px)] text-muted ring-1 ring-inset ring-[#b9adb2]",
  cancelled: "",
  no_show: "",
};

const weekday = new Intl.DateTimeFormat("ru", { timeZone: "UTC", weekday: "short" });
const month = new Intl.DateTimeFormat("ru", { timeZone: "UTC", month: "short" });
const isWeekend = (date: string) => [0, 6].includes(new Date(date).getUTCDay());

export function DayName({ date, today }: { date: string; today: string }) {
  return (
    <>
      <span className="block text-sm">{weekday.format(Date.parse(date))}</span>
      <b>{Number(date.slice(8))}</b>
      <span className="block text-xs">
        {date === today ? "сегодня" : month.format(Date.parse(date))}
      </span>
    </>
  );
}

/** Полоса начинается и кончается в середине дня: выезд и заезд рядом. */
function placeBar(bar: BoardBar, days: string[]) {
  const start = days.indexOf(bar.from);
  const end = days.indexOf(bar.to);
  return `${start < 0 ? 2 : start * 2 + 3} / ${end < 0 ? days.length * 2 + 2 : end * 2 + 3}`;
}

export function BoardGrid({
  days,
  today,
  types,
  rooms,
  bars,
}: {
  days: string[];
  today: string;
  types: RoomType[];
  rooms: Room[];
  bars: BoardBar[];
}) {
  const line =
    "grid grid-cols-[7.5rem_repeat(28,minmax(1.4rem,1fr))] border-t border-border";

  return (
    <div className="panel overflow-x-auto p-0 max-md:hidden">
      <div className="min-w-[55rem]">
        <div className={`${line} border-t-0`}>
          <span className="self-center px-3 font-semibold">Номер</span>
          {days.map((date) => (
            <div
              key={date}
              className={`col-span-2 border-l border-border py-1.5 text-center leading-tight ${
                date === today
                  ? "bg-cherry text-white"
                  : isWeekend(date)
                    ? "text-cherry"
                    : ""
              }`}
            >
              <DayName date={date} today={today} />
            </div>
          ))}
        </div>
        {types.map((type) => (
          <section key={type.id} aria-label={type.name}>
            <h2 className="border-t border-border bg-canvas px-3 py-1 text-sm font-semibold">
              {type.name}, {formatMoney(type.price)}
            </h2>
            {rooms
              .filter((room) => room.typeId === type.id)
              .map((room) => (
                <div key={room.id} className={line}>
                  <div className="sticky left-0 z-2 row-start-1 flex h-12 items-center gap-2 bg-surface px-3 font-bold">
                    <span className="truncate">{room.name}</span>
                    {!room.isClean && (
                      <span className="rounded bg-tint px-1 text-xs font-semibold text-cherry-deep">
                        убрать
                      </span>
                    )}
                  </div>
                  {days.map((date, index) => {
                    const place = { gridColumn: `${index * 2 + 2} / span 2` };
                    const look = `row-start-1 h-12 border-l border-border ${date === today ? "bg-[#fdf3f6]" : ""}`;
                    // С клавиатуры бронь создаётся кнопкой: сотни клеток не обойти.
                    return date < today ? (
                      <span key={date} style={place} className={look} />
                    ) : (
                      <Link
                        key={date}
                        href={`/bookings/new?from=${date}&to=${addDays(date, 1)}&room=${room.id}`}
                        prefetch={false}
                        tabIndex={-1}
                        aria-label={`Номер ${room.name}, ${date}: новая бронь`}
                        style={place}
                        className={`${look} grid place-items-center text-transparent hover:bg-tint hover:text-cherry`}
                      >
                        +
                      </Link>
                    );
                  })}
                  {bars
                    .filter((bar) => bar.roomId === room.id)
                    .map((bar) => {
                      const text = `${bar.title}, ${barNames[bar.status]}${bar.hasDebt ? ", долг" : ""}`;
                      const props = {
                        title: text,
                        style: { gridColumn: placeBar(bar, days) },
                        className: `z-1 row-start-1 mx-0.5 truncate self-center rounded-lg px-2 py-1.5 text-sm font-semibold ${barLooks[bar.status]}`,
                      };
                      return bar.bookingId ? (
                        <Link key={bar.id} href={`/bookings/${bar.bookingId}`} prefetch={false} {...props}>
                          {text}
                        </Link>
                      ) : (
                        <span key={bar.id} {...props}>
                          {text}
                        </span>
                      );
                    })}
                </div>
              ))}
          </section>
        ))}
      </div>
    </div>
  );
}
