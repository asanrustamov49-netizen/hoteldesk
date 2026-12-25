import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { PageHead } from "@/components/ui/page-head";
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
    "inline-flex min-h-11 items-center rounded-full px-4 font-medium hover:bg-tint aria-[current]:bg-cherry aria-[current]:font-semibold aria-[current]:text-white";

  return (
    <div className="flex flex-col gap-5">
      <PageHead
        title="Шахматка"
        hint={
          <>
            <span className="max-md:hidden">
              Строка — номер, столбец — день. Нажмите на свободную клетку, чтобы создать
              бронь, или на полосу, чтобы её открыть.
            </span>
            <span className="md:hidden">
              Кто в каком номере в выбранный день. Нажмите на имя, чтобы открыть бронь.
            </span>
          </>
        }
      >
        <Link href="/bookings/new" className={`${buttonClass()} lg:hidden`}>
          <Icon name="plus" />
          Новая бронь
        </Link>
      </PageHead>
      <nav aria-label="Период" className="flex gap-2">
        <Link
          href={hrefOf({ from: addDays(from, -7) })}
          aria-label="На неделю назад"
          className={buttonClass("outline")}
        >
          <Icon name="back" />
        </Link>
        <Link href={typeId ? `/board?type=${typeId}` : "/board"} className={buttonClass("outline")}>
          Сегодня
        </Link>
        <Link
          href={hrefOf({ from: addDays(from, 7) })}
          aria-label="На неделю вперёд"
          className={buttonClass("outline")}
        >
          <Icon name="next" />
        </Link>
      </nav>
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
