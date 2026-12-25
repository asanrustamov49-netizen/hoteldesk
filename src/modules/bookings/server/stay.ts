import "server-only";
import type { PoolClient } from "pg";
import { getTime, getToday } from "@/lib/dates";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { addBillLine } from "@/modules/billing/server/lines";
import { lockRoom } from "@/modules/rooms/server/rooms";
import {
  earliestEnd,
  findCurrent,
  trimNights,
  type Nights,
} from "../nights";
import { nextStatus, type BookingError } from "../statuses";
import { lockBooking, orRefusal, Refusal } from "./refusal";

type Result = { id: string } | { error: BookingError };

export async function readNights(
  hotelId: string,
  id: string,
  client: Pick<PoolClient, "query"> = getPool(),
): Promise<Nights[]> {
  const { rows } = await client.query<Nights>(
    `SELECT p.id, p.room_id AS "roomId", r.type_id AS "typeId", r.name AS room,
       lower(p.period) AS from, upper(p.period) AS to, p.price
     FROM room_periods p JOIN rooms r ON r.id = p.room_id
     WHERE p.hotel_id = $1 AND p.booking_id = $2 ORDER BY p.period`,
    [hotelId, id],
  );
  return rows;
}

/** Блокирует бронь и отдаёт её ночи, если гость сейчас живёт. */
async function lockLiving(client: PoolClient, hotelId: string, id: string) {
  if ((await lockBooking(client, hotelId, id)) !== "checked_in") {
    throw new Refusal("outdated");
  }
  return readNights(hotelId, id, client);
}

const setEnd = (client: PoolClient, periodId: string, end: string) =>
  client.query(
    `UPDATE room_periods SET period = daterange(lower(period), $2) WHERE id = $1`,
    [periodId, end],
  );

const addNights = (
  client: PoolClient,
  hotelId: string,
  bookingId: string,
  part: Pick<Nights, "roomId" | "from" | "to" | "price">,
) =>
  client.query(
    `INSERT INTO room_periods (hotel_id, room_id, period, kind, booking_id, price)
     VALUES ($1, $2, daterange($3, $4), 'stay', $5, $6)`,
    [hotelId, part.roomId, part.from, part.to, bookingId, part.price],
  );

const makeDirty = (client: PoolClient, roomId: string) =>
  client.query("UPDATE rooms SET is_clean = false WHERE id = $1", [roomId]);

/** Прошлый гость мог задержаться: по датам номер свободен, а на деле нет. */
async function refuseOccupied(
  client: PoolClient,
  roomId: string,
  bookingId: string,
  today: string,
) {
  const { rowCount } = await client.query(
    `SELECT 1 FROM room_periods p JOIN bookings b ON b.id = p.booking_id
     WHERE p.room_id = $1 AND b.id <> $2 AND b.status = 'checked_in'
       AND lower(p.period) <= $3::date AND NOT EXISTS (
         SELECT 1 FROM room_periods n WHERE n.booking_id = b.id
           AND n.period > p.period AND lower(n.period) <= $3::date)`,
    [roomId, bookingId, today],
  );
  if (rowCount) throw new Refusal("occupied");
}

export async function checkInWith(
  client: PoolClient,
  actor: Actor,
  id: string,
  confirmDirty = false,
  now = new Date(),
): Promise<void> {
  const status = nextStatus(
    await lockBooking(client, actor.hotelId, id),
    "checkIn",
  );
  if (!status) throw new Refusal("outdated");
  const today = getToday(now);
  const [stay] = await readNights(actor.hotelId, id, client);
  await client.query("SELECT 1 FROM rooms WHERE id = $1 FOR UPDATE", [stay.roomId]);
  const { rows } = await client.query<{ isClean: boolean; checkOut: string }>(
    `SELECT r.is_clean AS "isClean", to_char(h.check_out_time, 'HH24:MI') AS "checkOut"
     FROM rooms r JOIN hotels h ON h.id = r.hotel_id WHERE r.id = $1`,
    [stay.roomId],
  );
  if (today < stay.from) throw new Refusal("early");
  // Приехавшего после полуночи можно заселить до часа выезда.
  if (today > stay.to || (today === stay.to && getTime(now) >= rows[0].checkOut)) {
    throw new Refusal("late");
  }
  await refuseOccupied(client, stay.roomId, id, today);
  if (!rows[0].isClean && !confirmDirty) throw new Refusal("dirty");

  await client.query(
    "UPDATE bookings SET status = $2, checked_in_at = $3 WHERE id = $1",
    [id, status, now],
  );
  await writeAudit(client, actor, "booking.checkIn", { entityId: id });
}

export const checkIn = (
  actor: Actor,
  id: string,
  confirmDirty = false,
  now = new Date(),
): Promise<Result> =>
  orRefusal(() =>
    withTransaction(async (client) => {
      await checkInWith(client, actor, id, confirmDirty, now);
      return { id };
    }),
  );

/** В той же категории цена прежняя, в другой — её текущая. */
async function priceIn(
  client: PoolClient,
  hotelId: string,
  roomId: string,
  bookingId: string,
  before: Nights,
) {
  const room = await lockRoom(client, hotelId, roomId);
  if (!room) throw new Refusal("missing");
  const { rows } = await client.query<{ people: number }>(
    "SELECT guests_count AS people FROM bookings WHERE id = $1",
    [bookingId],
  );
  if (rows[0].people > room.capacity) throw new Refusal("capacity");
  return room.typeId === before.typeId ? before.price : room.price;
}

/** Дополнительные ночи в том же номере, а если он занят — в другом. */
export async function extendStay(
  actor: Actor,
  id: string,
  { to, roomId }: { to: string; roomId: string },
  now = new Date(),
): Promise<Result> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const stay = await lockLiving(client, actor.hotelId, id);
      const today = getToday(now);
      const last = stay.at(-1)!;
      if (to <= last.to || to < today) throw new Refusal("sooner");

      if (roomId === last.roomId) {
        await setEnd(client, last.id, to);
      } else {
        // Уже прожитые сверх срока ночи остаются за прежним номером.
        const start = today > last.to ? today : last.to;
        if (to <= start) throw new Refusal("sooner");
        if (start !== last.to) await setEnd(client, last.id, start);
        const price = await priceIn(client, actor.hotelId, roomId, id, last);
        if (start === today) {
          await refuseOccupied(client, roomId, id, today);
        }
        await addNights(client, actor.hotelId, id, { roomId, from: start, to, price });
        await makeDirty(client, last.roomId);
      }
      await writeAudit(client, actor, "booking.extend", {
        entityId: id,
        changes: { to: [last.to, to] },
      });
      return { id };
    }),
  );
}

/** Сегодняшняя ночь уже в новом номере, прошедшие остаются за старым. */
export async function moveGuest(
  actor: Actor,
  id: string,
  roomId: string,
  now = new Date(),
): Promise<Result> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const stay = await lockLiving(client, actor.hotelId, id);
      const today = getToday(now);
      const current = findCurrent(stay, today);
      if (current.to <= today) throw new Refusal("overdue");
      if (current.roomId === roomId) throw new Refusal("outdated");

      const price = await priceIn(client, actor.hotelId, roomId, id, current);
      await refuseOccupied(client, roomId, id, today);
      if (current.from === today) {
        await client.query(
          "UPDATE room_periods SET room_id = $2, price = $3 WHERE id = $1",
          [current.id, roomId, price],
        );
      } else {
        await setEnd(client, current.id, today);
        await addNights(client, actor.hotelId, id, {
          roomId,
          from: today,
          to: current.to,
          price,
        });
      }
      await makeDirty(client, current.roomId);
      await writeAudit(client, actor, "booking.move", {
        entityId: id,
        changes: { roomBefore: current.room, price: [current.price, price] },
      });
      return { id };
    }),
  );
}

/** Прошедшие ночи не меняются. */
export async function setNightPrice(
  actor: Actor,
  id: string,
  { price, reason }: { price: string; reason: string },
  now = new Date(),
): Promise<Result> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      if (actor.role !== "admin") throw new Refusal("forbidden");
      const status = await lockBooking(client, actor.hotelId, id);
      if (status !== "booked" && status !== "checked_in") {
        throw new Refusal("outdated");
      }
      const today = getToday(now);
      const stay = await readNights(actor.hotelId, id, client);
      const ahead = stay.filter(({ to }) => status === "booked" || to > today);
      if (!ahead.length) throw new Refusal("overdue");

      for (const part of ahead) {
        if (status === "checked_in" && part.from < today) {
          await setEnd(client, part.id, today);
          await addNights(client, actor.hotelId, id, { ...part, from: today, price });
        } else {
          await client.query("UPDATE room_periods SET price = $2 WHERE id = $1", [
            part.id,
            price,
          ]);
        }
      }
      await writeAudit(client, actor, "booking.price", {
        entityId: id,
        reason,
        changes: { price: [ahead[0].price, price] },
      });
      return { id };
    }),
  );
}

export type CheckOutInput = {
  /** Гость задержался: добавить ночи, взять доплату или он уехал вовремя. */
  overstay?: "nights" | "onTime" | "fee";
  fee?: string;
  /** Почему выселяем с долгом. */
  reason?: string;
};

export async function checkOut(
  actor: Actor,
  id: string,
  { overstay, fee, reason }: CheckOutInput = {},
  now = new Date(),
): Promise<Result> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const stay = await lockLiving(client, actor.hotelId, id);
      const status = nextStatus("checked_in", "checkOut")!;
      const today = getToday(now);
      const last = stay.at(-1)!;
      const end = earliestEnd(stay, today);

      if (last.to < today) {
        if (overstay === "nights") {
          await setEnd(client, last.id, today);
        } else if (overstay === "fee" && fee) {
          await addBillLine(client, actor, {
            bookingId: id,
            name: "Поздний выезд",
            price: fee,
            quantity: 1,
            key: crypto.randomUUID(),
          });
        } else if (overstay !== "onTime") {
          throw new Refusal("overstay");
        }
      } else if (end < last.to) {
        const lived = trimNights(stay, end);
        // Ночей, до которых гость не дожил, как будто и не было.
        await client.query(
          "DELETE FROM room_periods WHERE booking_id = $1 AND NOT id = ANY($2)",
          [id, lived.map((part) => part.id)],
        );
        await setEnd(client, lived.at(-1)!.id, end);
      }

      const { rows } = await client.query<{ balance: string; hasDebt: boolean }>(
        `SELECT balance, balance > 0 AS "hasDebt"
         FROM booking_bills WHERE booking_id = $1`,
        [id],
      );
      if (rows[0].hasDebt) {
        if (actor.role !== "admin") throw new Refusal("debt");
        if (!reason) throw new Refusal("debtReason");
      }

      await client.query(
        "UPDATE bookings SET status = $2, checked_out_at = $3 WHERE id = $1",
        [id, status, now],
      );
      await client.query(
        "UPDATE room_periods SET holds_room = false WHERE booking_id = $1",
        [id],
      );
      await makeDirty(client, findCurrent(stay, today).roomId);
      await writeAudit(client, actor, "booking.checkOut", {
        entityId: id,
        reason: rows[0].hasDebt ? reason : undefined,
        changes: { to: [last.to, last.to > end ? end : last.to], debt: rows[0].balance },
      });
      return { id };
    }),
  );
}
