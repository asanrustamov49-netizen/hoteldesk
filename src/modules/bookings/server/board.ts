import "server-only";
import { getPool } from "@/lib/db";
import type { BookingStatus } from "../statuses";

export type BoardBar = {
  id: string;
  roomId: string;
  bookingId: string | null;
  from: string;
  to: string;
  /** Имя гостя или причина ремонта. */
  title: string;
  status: BookingStatus | "repair";
  hasDebt: boolean;
};

/** Все полосы за период одним запросом, сколько бы ни было номеров. */
export async function listBars(
  hotelId: string,
  from: string,
  to: string,
): Promise<BoardBar[]> {
  const { rows } = await getPool().query<BoardBar>(
    `SELECT p.id, p.room_id AS "roomId", p.booking_id AS "bookingId",
       lower(p.period) AS from, upper(p.period) AS to,
       coalesce(g.name, p.reason) AS title, coalesce(b.status, 'repair') AS status,
       coalesce(b.status IN ('checked_in', 'checked_out') AND f.balance > 0, false)
         AS "hasDebt"
     FROM room_periods p
     LEFT JOIN bookings b ON b.id = p.booking_id
     LEFT JOIN guests g ON g.id = b.guest_id
     LEFT JOIN booking_bills f ON f.booking_id = b.id
     WHERE p.hotel_id = $1 AND p.period && daterange($2, $3, '[]')
       AND (p.holds_room OR b.status = 'checked_out')
     ORDER BY p.holds_room, p.period`,
    [hotelId, from, to],
  );
  return rows;
}
