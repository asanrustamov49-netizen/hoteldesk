import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { addDays, getToday } from "@/lib/dates";
import { requireUser } from "@/modules/auth/server/current-user";
import { BoardDay } from "@/modules/bookings/components/board-day";
import {
  BoardGrid,
  barLooks,
  barNames,
} from "@/modules/bookings/components/board-grid";
import { dateSchema, uuidSchema } from "@/modules/bookings/schemas";
import { listBars } from "@/modules/bookings/server/board";
import { listRooms, listTypes } from "@/modules/rooms/server/rooms";

export const metadata: Metadata = { title: "Шахматка" };

const DAYS = 14;

export default async function BoardPage({ searchParams }: PageProps<"/board">) {
  const { hotel } = await requireUser();
  const params = await searchParams;
  const today = getToday();
  const from = dateSchema.safeParse(params.from).data ?? addDays(today, -3);
  const typeId = uuidSchema.safeParse(params.type).data;
  const days = Array.from({ length: DAYS }, (_, index) => addDays(from, index));
  const asked = dateSchema.safeParse(params.day).data;
  const day =
    asked && days.includes(asked) ? asked : days.includes(today) ? today : from;

  const [rooms, types, bars] = await Promise.all([
    listRooms(hotel.id),
    listTypes(hotel.id),
    listBars(hotel.id, from, days[DAYS - 1]),
  ]);
  const shown = typeId ? types.filter((type) => type.id === typeId) : types;

  const hrefOf = (next: { from?: string; type?: string; day?: string }) =>
    `/board?${new URLSearchParams({
      from: next.from ?? from,
      ...((next.type ?? typeId) && { type: next.type ?? typeId }),
      ...(next.day && { day: next.day }),
    })}`;
  const dayWeek = Math.floor(days.indexOf(day) / 7) * 7;
  const chip =
    "inline-flex min-h-11 items-center rounded-control px-3 aria-[current]:bg-tint aria-[current]:font-semibold aria-[current]:text-cherry-deep";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="text-3xl font-bold">Шахматка</h1>
        <nav aria-label="Период" className="flex gap-3 max-sm:order-last max-sm:w-full">
        <Link
          href={hrefOf({ from: addDays(from, -7) })}
          aria-label="На неделю назад"
          className={buttonClass("outline")}
        >
          ←
        </Link>
        <Link href={typeId ? `/board?type=${typeId}` : "/board"} className={buttonClass("outline")}>
          Сегодня
        </Link>
        <Link
          href={hrefOf({ from: addDays(from, 7) })}
          aria-label="На неделю вперёд"
          className={buttonClass("outline")}
        >
          →
        </Link>
        </nav>
        <Link href="/bookings/new" className={`${buttonClass()} ml-auto`}>
          Новая бронь
        </Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <nav aria-label="Категория" className="flex flex-wrap">
          <Link
            href={`/board?from=${from}`}
            aria-current={typeId ? undefined : "true"}
            className={chip}
          >
            Все
          </Link>
          {types.map((type) => (
            <Link
              key={type.id}
              href={hrefOf({ type: type.id })}
              aria-current={type.id === typeId ? "true" : undefined}
              className={chip}
            >
              {type.name}
            </Link>
          ))}
        </nav>
        <ul className="flex gap-4 text-sm max-md:hidden">
          {(["checked_in", "booked", "checked_out", "repair"] as const).map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span className={`h-4 w-6 rounded ${barLooks[status]}`} />
              {barNames[status]}
            </li>
          ))}
        </ul>
      </div>
      {rooms.length === 0 ? (
        <p className="text-muted">Номеров пока нет. Их добавляет администратор.</p>
      ) : (
        <>
          <BoardGrid days={days} today={today} types={shown} rooms={rooms} bars={bars} />
          <BoardDay
            day={day}
            days={days.slice(dayWeek, dayWeek + 7)}
            today={today}
            types={shown}
            rooms={rooms}
            bars={bars}
            hrefOf={(next) => hrefOf({ day: next })}
          />
        </>
      )}
    </div>
  );
}
