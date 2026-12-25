import "server-only";
import { getToday } from "@/lib/dates";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { lockRoom } from "@/modules/rooms/server/rooms";
import type { BookingError } from "../statuses";
import { orRefusal, Refusal } from "./refusal";

export type FreeRoom = {
  id: string;
  name: string;
  typeName: string;
  capacity: number;
  price: string;
  isClean: boolean;
  /** По датам номер свободен, но прошлый гость ещё не выехал. */
  isLived: boolean;
};

/** Подсказка для формы. Окончательно решает база при сохранении. */
export async function findFreeRooms(
  hotelId: string,
  search: { from: string; to: string; people: number },
  ownBookingId: string | null = null,
): Promise<FreeRoom[]> {
  const { rows } = await getPool().query<FreeRoom>(
    `SELECT r.id, r.name, t.name AS "typeName", t.capacity, t.price,
       r.is_clean AS "isClean",
       EXISTS (
         SELECT 1 FROM room_periods p JOIN bookings b ON b.id = p.booking_id
         WHERE p.room_id = r.id AND b.status = 'checked_in'
           AND b.id IS DISTINCT FROM $5::uuid
           AND $2::date = $6::date AND lower(p.period) <= $6::date
           AND NOT EXISTS (
             SELECT 1 FROM room_periods n WHERE n.booking_id = b.id
               AND n.period > p.period AND lower(n.period) <= $6::date)
       ) AS "isLived"
     FROM rooms r JOIN room_types t ON t.id = r.type_id
     WHERE r.hotel_id = $1 AND r.is_active AND t.capacity >= $4
       AND NOT EXISTS (
         SELECT 1 FROM room_periods p
         WHERE p.room_id = r.id AND p.holds_room
           AND p.period && daterange($2::date, $3::date)
           -- У ремонта брони нет, он занимает номер всегда.
           AND (p.booking_id IS NULL OR p.booking_id IS DISTINCT FROM $5::uuid))
     ORDER BY t.price, length(r.name), r.name`,
    [hotelId, search.from, search.to, search.people, ownBookingId, getToday()],
  );
  return rows;
}

export async function startRepair(
  actor: Actor,
  repair: { roomId: string; from: string; to: string; reason: string },
): Promise<{ error?: BookingError }> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      if (repair.from < getToday()) throw new Refusal("past");
      if (!(await lockRoom(client, actor.hotelId, repair.roomId))) {
        throw new Refusal("missing");
      }
      await client.query(
        `INSERT INTO room_periods (hotel_id, room_id, period, kind, reason)
         VALUES ($1, $2, daterange($3, $4), 'repair', $5)`,
        [actor.hotelId, repair.roomId, repair.from, repair.to, repair.reason],
      );
      await writeAudit(client, actor, "repair.start", {
        entityId: repair.roomId,
        reason: repair.reason,
        changes: { from: repair.from, to: repair.to },
      });
      return {};
    }),
  );
}

export async function endRepair(actor: Actor, periodId: string): Promise<void> {
  await withTransaction(async (client) => {
    const { rows } = await client.query<{ roomId: string }>(
      `UPDATE room_periods SET
         -- Прошедшие дни ремонта остаются для отчёта по загрузке.
         holds_room = lower(period) < $3::date,
         period = CASE WHEN lower(period) < $3::date
           THEN daterange(lower(period), $3::date) ELSE period END
       WHERE hotel_id = $1 AND id = $2 AND kind = 'repair' AND holds_room
         AND upper(period) > $3::date
       RETURNING room_id AS "roomId"`,
      [actor.hotelId, periodId, getToday()],
    );
    if (rows[0]) {
      await writeAudit(client, actor, "repair.end", { entityId: rows[0].roomId });
    }
  });
}
