import "server-only";
import { DatabaseError } from "pg";
import { getToday } from "@/lib/dates";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { lockRoom } from "@/modules/rooms/server/rooms";
import type { BookingError } from "../statuses";

/** Прерывает транзакцию понятной причиной. */
export class Refusal extends Error {
  constructor(readonly code: BookingError) {
    super(code);
  }
}

/** Пересечение дат находит база (23P01), остальное — правила в коде. */
export async function orRefusal<Result>(
  work: () => Promise<Result>,
): Promise<Result | { error: BookingError }> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Refusal) return { error: error.code };
    if (error instanceof DatabaseError && error.code === "23P01") {
      return { error: "busy" };
    }
    throw error;
  }
}

export type FreeRoom = {
  id: string;
  name: string;
  typeName: string;
  capacity: number;
  price: string;
  isClean: boolean;
};

/** Подсказка для формы. Окончательно решает база при сохранении. */
export async function findFreeRooms(
  hotelId: string,
  search: { from: string; to: string; people: number },
  ownBookingId: string | null = null,
): Promise<FreeRoom[]> {
  const { rows } = await getPool().query<FreeRoom>(
    `SELECT r.id, r.name, t.name AS "typeName", t.capacity, t.price,
       r.is_clean AS "isClean"
     FROM rooms r JOIN room_types t ON t.id = r.type_id
     WHERE r.hotel_id = $1 AND r.is_active AND t.capacity >= $4
       AND NOT EXISTS (
         SELECT 1 FROM room_periods p
         WHERE p.room_id = r.id AND p.holds_room
           AND p.period && daterange($2::date, $3::date)
           -- У ремонта брони нет, он занимает номер всегда.
           AND (p.booking_id IS NULL OR p.booking_id IS DISTINCT FROM $5::uuid))
     ORDER BY t.price, length(r.name), r.name`,
    [hotelId, search.from, search.to, search.people, ownBookingId],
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
      `UPDATE room_periods SET holds_room = false
       WHERE hotel_id = $1 AND id = $2 AND kind = 'repair' AND holds_room
       RETURNING room_id AS "roomId"`,
      [actor.hotelId, periodId],
    );
    if (rows[0]) {
      await writeAudit(client, actor, "repair.end", { entityId: rows[0].roomId });
    }
  });
}
