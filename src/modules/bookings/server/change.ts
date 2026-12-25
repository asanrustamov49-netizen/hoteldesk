import "server-only";
import type { PoolClient } from "pg";
import { getToday } from "@/lib/dates";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { addGuest, type GuestInput } from "@/modules/guests/server/guests";
import { lockRoom } from "@/modules/rooms/server/rooms";
import { nextStatus, type BookingError } from "../statuses";
import { lockBooking, orRefusal, Refusal } from "./refusal";
import { checkInWith } from "./stay";

export type StayInput = {
  roomId: string;
  from: string;
  to: string;
  people: number;
};

type Result = { id: string } | { error: BookingError };

/** Тот же ключ уже сохранён: нажали дважды или повторился запрос. */
class Repeated extends Error {}

async function findByKey(hotelId: string, key: string) {
  const { rows } = await getPool().query<{ id: string }>(
    "SELECT id FROM bookings WHERE hotel_id = $1 AND idempotency_key = $2",
    [hotelId, key],
  );
  return rows[0];
}

type NewBooking = StayInput & {
  /** Известный гость или данные нового. */
  guest: { id: string } | GuestInput;
  comment: string | null;
  key: string;
  /** Гость уже у стойки: бронь и заселение одним действием. */
  checkIn?: boolean;
  /** Цена ночи, обещанная в заявке. Без неё берётся цена категории. */
  price?: string;
};

/** Внутри чужой транзакции: так бронь создаётся вместе с ответом на заявку. */
export async function bookWith(
  client: PoolClient,
  actor: Actor,
  input: NewBooking,
): Promise<{ id: string }> {
  const { hotelId, userId } = actor;
  if (input.from < getToday()) throw new Refusal("past");
  const room = await lockRoom(client, hotelId, input.roomId);
  if (!room) throw new Refusal("missing");
  if (input.people > room.capacity) throw new Refusal("capacity");

  const guestId =
    "id" in input.guest ? input.guest.id : await addGuest(client, hotelId, input.guest);
  // Гость другой гостиницы не подойдёт: строка просто не вставится.
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO bookings
       (hotel_id, guest_id, guests_count, comment, created_by, idempotency_key)
     SELECT $1, g.id, $3, $4, $5, $6
     FROM guests g WHERE g.hotel_id = $1 AND g.id = $2
     ON CONFLICT (hotel_id, idempotency_key) DO NOTHING RETURNING id`,
    [hotelId, guestId, input.people, input.comment, userId, input.key],
  );
  if (!rows[0]) throw new Repeated();

  await client.query(
    `INSERT INTO room_periods (hotel_id, room_id, period, kind, booking_id, price)
     VALUES ($1, $2, daterange($3, $4), 'stay', $5, $6)`,
    [hotelId, input.roomId, input.from, input.to, rows[0].id, input.price ?? room.price],
  );
  await writeAudit(client, actor, "booking.create", {
    entityId: rows[0].id,
    changes: { from: input.from, to: input.to },
  });
  if (input.checkIn) await checkInWith(client, actor, rows[0].id);
  return { id: rows[0].id };
}

export async function createBooking(actor: Actor, input: NewBooking): Promise<Result> {
  try {
    return await orRefusal(() =>
      withTransaction((client) => bookWith(client, actor, input)),
    );
  } catch (error) {
    if (!(error instanceof Repeated)) throw error;
    return (await findByKey(actor.hotelId, input.key)) ?? { error: "missing" };
  }
}

/** Даты, номер и число гостей до заезда. */
export async function changeBooking(
  actor: Actor,
  id: string,
  input: StayInput,
): Promise<Result> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const status = await lockBooking(client, actor.hotelId, id);
      if (status !== "booked") throw new Refusal("outdated");
      const { rows } = await client.query<{
        periodId: string;
        from: string;
        to: string;
        price: string;
        typeId: string;
        room: string;
      }>(
        `SELECT p.id AS "periodId", lower(p.period) AS from, upper(p.period) AS to,
           p.price, r.type_id AS "typeId", r.name AS room
         FROM room_periods p JOIN rooms r ON r.id = p.room_id
         WHERE p.booking_id = $1`,
        [id],
      );
      const old = rows[0];
      // Просроченный заезд можно оставить, но не сдвинуть ещё раньше.
      if (input.from < getToday() && input.from !== old.from) {
        throw new Refusal("past");
      }
      const room = await lockRoom(client, actor.hotelId, input.roomId);
      if (!room) throw new Refusal("missing");
      if (input.people > room.capacity) throw new Refusal("capacity");

      const price = room.typeId === old.typeId ? old.price : room.price;
      await client.query(
        `UPDATE room_periods SET room_id = $2, period = daterange($3, $4), price = $5
         WHERE id = $1`,
        [old.periodId, input.roomId, input.from, input.to, price],
      );
      await client.query("UPDATE bookings SET guests_count = $2 WHERE id = $1", [
        id,
        input.people,
      ]);
      await writeAudit(client, actor, "booking.change", {
        entityId: id,
        changes: {
          from: [old.from, input.from],
          to: [old.to, input.to],
          price: [old.price, price],
          roomBefore: old.room,
        },
      });
      return { id };
    }),
  );
}

/** Отмена или незаезд. Удержание остаётся в счёте вместо проживания. */
export async function closeBooking(
  actor: Actor,
  id: string,
  move: "cancel" | "noShow",
  { reason, retention }: { reason: string; retention: string },
  now = new Date(),
): Promise<Result> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const status = nextStatus(
        await lockBooking(client, actor.hotelId, id),
        move,
      );
      if (!status) throw new Refusal("outdated");
      const { rows } = await client.query<{ from: string; fits: boolean }>(
        `SELECT (SELECT min(lower(period)) FROM room_periods
             WHERE booking_id = $1) AS from, stay >= $2::numeric AS fits
         FROM booking_bills WHERE booking_id = $1`,
        [id, retention],
      );
      if (!rows[0].fits) throw new Refusal("retention");
      if (move === "noShow" && rows[0].from >= getToday(now)) {
        throw new Refusal("notLate");
      }
      await client.query(
        `UPDATE bookings SET status = $2, cancel_reason = $3, retention = $4
         WHERE id = $1`,
        [id, status, reason, retention],
      );
      await client.query(
        "UPDATE room_periods SET holds_room = false WHERE booking_id = $1",
        [id],
      );
      await writeAudit(client, actor, `booking.${move}`, {
        entityId: id,
        reason,
        changes: { retention },
      });
      return { id };
    }),
  );
}
