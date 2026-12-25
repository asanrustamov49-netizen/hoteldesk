import "server-only";
import { getPool } from "@/lib/db";
import type { BookingStatus } from "../statuses";

export type BookingLine = {
  id: string;
  number: string;
  guestId: string;
  guestName: string;
  phone: string;
  people: number;
  status: BookingStatus;
  from: string;
  to: string;
  roomId: string;
  room: string;
  typeName: string;
  price: string;
  /** Начислено и остаток: больше нуля — долг, меньше — вернуть гостю. */
  total: string;
  balance: string;
  isClean: boolean;
  comment: string | null;
  cancelReason: string | null;
};

// После переселения у брони несколько периодов: даты общие, номер — тот,
// где гость сейчас: последний из начавшихся.
const now = `(lower(p.period) <= (now() AT TIME ZONE 'Asia/Bishkek')::date) DESC, p.period`;
const select = `
  SELECT b.id, b.number, b.guest_id AS "guestId", g.name AS "guestName", g.phone,
    b.guests_count AS people, b.status, b.comment,
    b.cancel_reason AS "cancelReason", s.*,
    f.charged AS total, f.balance
  FROM bookings b
  JOIN guests g ON g.id = b.guest_id
  JOIN booking_bills f ON f.booking_id = b.id
  JOIN LATERAL (
    SELECT min(lower(p.period)) AS from, max(upper(p.period)) AS to,
      (array_agg(r.id ORDER BY ${now} DESC))[1] AS "roomId",
      (array_agg(r.name ORDER BY ${now} DESC))[1] AS room,
      (array_agg(t.name ORDER BY ${now} DESC))[1] AS "typeName",
      (array_agg(p.price ORDER BY ${now} DESC))[1] AS price,
      (array_agg(r.is_clean ORDER BY ${now} DESC))[1] AS "isClean"
    FROM room_periods p
    JOIN rooms r ON r.id = p.room_id JOIN room_types t ON t.id = r.type_id
    WHERE p.booking_id = b.id
  ) s ON true
  WHERE b.hotel_id = $1`;

export const BOOKINGS_PER_PAGE = 20;

export async function listBookings(
  hotelId: string,
  {
    status,
    date,
    page,
  }: { status: BookingStatus | null; date: string | null; page: number },
) {
  const { rows } = await getPool().query<BookingLine>(
    `${select} AND ($2::text IS NULL OR b.status = $2)
       AND ($3::date IS NULL OR $3::date BETWEEN s.from AND s.to)
     ORDER BY s.from DESC, b.number DESC LIMIT $4 OFFSET $5`,
    [hotelId, status, date, BOOKINGS_PER_PAGE + 1, (page - 1) * BOOKINGS_PER_PAGE],
  );
  return {
    bookings: rows.slice(0, BOOKINGS_PER_PAGE),
    hasMore: rows.length > BOOKINGS_PER_PAGE,
  };
}

export async function getBooking(hotelId: string, id: string) {
  const { rows } = await getPool().query<BookingLine>(`${select} AND b.id = $2`, [
    hotelId,
    id,
  ]);
  return rows[0] ?? null;
}

export async function listGuestBookings(hotelId: string, guestId: string) {
  const { rows } = await getPool().query<BookingLine>(
    `${select} AND b.guest_id = $2 ORDER BY s.from DESC`,
    [hotelId, guestId],
  );
  return rows;
}

/** По имени, цифрам телефона или номеру брони. */
export async function searchBookings(hotelId: string, text: string) {
  const digits = text.replace(/\D/g, "").replace(/^0/, "");
  const { rows } = await getPool().query<BookingLine>(
    `${select} AND (strpos(lower(g.name), lower($2)) > 0 OR b.number::text = $3
       OR (length($3) >= 5 AND strpos(g.phone, $3) > 0))
     ORDER BY s.from DESC LIMIT 6`,
    [hotelId, text, digits],
  );
  return rows;
}

/** Живущие и выехавшие гости, которые ещё должны. */
export async function listDebtors(hotelId: string) {
  const { rows } = await getPool().query<BookingLine>(
    `${select} AND b.status IN ('checked_in', 'checked_out') AND f.balance > 0
     ORDER BY s.to, b.number LIMIT 20`,
    [hotelId],
  );
  return rows;
}

/** Заезды и выезды дня, включая просроченные. */
export async function listDayMoves(hotelId: string, today: string) {
  const { rows } = await getPool().query<BookingLine>(
    `${select} AND ((b.status = 'booked' AND s.from <= $2::date)
       OR (b.status = 'checked_in' AND s.to <= $2::date))
     ORDER BY length(s.room), s.room`,
    [hotelId, today],
  );
  return {
    arrivals: rows.filter((line) => line.status === "booked"),
    departures: rows.filter((line) => line.status === "checked_in"),
  };
}
