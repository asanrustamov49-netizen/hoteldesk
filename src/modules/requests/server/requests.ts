import "server-only";
import { cache } from "react";
import { getToday } from "@/lib/dates";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { bookWith } from "@/modules/bookings/server/change";
import { orRefusal, Refusal } from "@/modules/bookings/server/refusal";
import type { BookingError } from "@/modules/bookings/statuses";
import type { RequestInput } from "../schemas";
import { listOffers } from "./offers";

const MAX_PER_PHONE = 3;
const MAX_PER_IP = 10;
const MAX_PER_HOTEL = 200;

export type SendError = "past" | "gone" | "price" | "limited";

/** Заявку отправляет гость без входа, поэтому всё проверяется заново. */
export async function createRequest(
  input: RequestInput,
  ip: string | null,
): Promise<{ number: string } | { error: SendError }> {
  if (input.from < getToday()) return { error: "past" };
  const { rows: types } = await getPool().query<{ hotelId: string }>(
    `SELECT hotel_id AS "hotelId" FROM room_types WHERE id = $1`,
    [input.typeId],
  );
  if (!types[0]) return { error: "gone" };
  const { hotelId } = types[0];
  const offer = (await listOffers(hotelId, input)).find(({ id }) => id === input.typeId);
  if (!offer?.free) return { error: "gone" };
  // Цену изменили, пока гость заполнял форму: он должен увидеть новую.
  if (Number(offer.price) !== Number(input.price)) return { error: "price" };

  return withTransaction(async (client) => {
    // Заявки одной гостиницы идут по очереди, иначе параллельные обойдут предел.
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `requests:${hotelId}`,
    ]);
    const { rows: same } = await client.query<{ number: string }>(
      "SELECT number FROM booking_requests WHERE hotel_id = $1 AND idempotency_key = $2",
      [hotelId, input.key],
    );
    if (same[0]) return same[0];
    await client.query(
      `UPDATE booking_requests SET ip = NULL
       WHERE ip IS NOT NULL AND created_at < now() - interval '1 day'`,
    );
    const { rows: counts } = await client.query<Record<"phone" | "ip" | "hotel", number>>(
      `SELECT count(*) FILTER (WHERE hotel_id = $1 AND phone = $2 AND status = 'new')::int AS phone,
         count(*) FILTER (WHERE ip = $3)::int AS ip,
         count(*) FILTER (WHERE hotel_id = $1 AND status = 'new')::int AS hotel
       FROM booking_requests WHERE (hotel_id = $1 AND status = 'new') OR ip = $3`,
      [hotelId, input.phone, ip],
    );
    const [count] = counts;
    if (
      count.phone >= MAX_PER_PHONE ||
      count.ip >= MAX_PER_IP ||
      count.hotel >= MAX_PER_HOTEL
    ) {
      return { error: "limited" as const };
    }
    const { rows } = await client.query<{ number: string }>(
      `INSERT INTO booking_requests (hotel_id, type_id, arrival, departure, guests_count,
         price, name, phone, comment, ip, idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING number`,
      [
        hotelId,
        input.typeId,
        input.from,
        input.to,
        input.people,
        offer.price,
        input.name,
        input.phone,
        input.comment,
        ip,
        input.key,
      ],
    );
    return rows[0];
  });
}

export type RequestLine = {
  id: string;
  number: string;
  typeName: string;
  from: string;
  to: string;
  people: number;
  total: string;
  name: string;
  phone: string;
  comment: string | null;
  createdAt: Date;
  free: number;
};

/** Новые заявки, старые сверху: кто раньше написал, тому раньше отвечают. */
export async function listRequests(hotelId: string): Promise<RequestLine[]> {
  const { rows } = await getPool().query<RequestLine>(
    `SELECT q.id, q.number, t.name AS "typeName", q.arrival AS "from", q.departure AS "to",
       q.guests_count AS people, q.price * (q.departure - q.arrival) AS total,
       q.name, q.phone, q.comment, q.created_at AS "createdAt",
       (SELECT count(*)::int FROM rooms r
        WHERE r.type_id = q.type_id AND r.is_active AND NOT EXISTS (
          SELECT 1 FROM room_periods p WHERE p.room_id = r.id AND p.holds_room
            AND p.period && daterange(q.arrival, q.departure))) AS free
     FROM booking_requests q JOIN room_types t ON t.id = q.type_id
     WHERE q.hotel_id = $1 AND q.status = 'new' ORDER BY q.created_at`,
    [hotelId],
  );
  return rows;
}

/** Нужно и меню, и экрану «Сегодня»: запрос к базе один. */
export const countRequests = cache(async (hotelId: string): Promise<number> => {
  const { rows } = await getPool().query<{ count: number }>(
    `SELECT count(*)::int AS count FROM booking_requests
     WHERE hotel_id = $1 AND status = 'new'`,
    [hotelId],
  );
  return rows[0].count;
});

/** Бронь создаётся в первом свободном номере категории по цене из заявки. */
export async function acceptRequest(
  actor: Actor,
  id: string,
): Promise<{ id: string } | { error: BookingError }> {
  const { hotelId } = actor;
  return orRefusal(() =>
    withTransaction(async (client) => {
      const { rows } = await client.query<
        RequestInput & { status: string }
      >(
        `SELECT status, type_id AS "typeId", arrival AS "from", departure AS "to",
           guests_count AS people, price, name, phone, comment
         FROM booking_requests WHERE hotel_id = $1 AND id = $2 FOR UPDATE`,
        [hotelId, id],
      );
      const request = rows[0];
      if (request?.status !== "new") throw new Refusal("answered");
      const { rows: rooms } = await client.query<{ id: string }>(
        `SELECT r.id FROM rooms r
         WHERE r.hotel_id = $1 AND r.type_id = $2 AND r.is_active AND NOT EXISTS (
           SELECT 1 FROM room_periods p WHERE p.room_id = r.id AND p.holds_room
             AND p.period && daterange($3::date, $4::date))
         ORDER BY r.is_clean DESC, length(r.name), r.name LIMIT 1`,
        [hotelId, request.typeId, request.from, request.to],
      );
      if (!rooms[0]) throw new Refusal("full");
      // Постоянный гость остаётся одной карточкой.
      const { rows: known } = await client.query<{ id: string }>(
        `SELECT id FROM guests WHERE hotel_id = $1 AND phone = $2
           AND lower(name) = lower($3) ORDER BY created_at LIMIT 1`,
        [hotelId, request.phone, request.name],
      );
      const booking = await bookWith(client, actor, {
        roomId: rooms[0].id,
        from: request.from,
        to: request.to,
        people: request.people,
        guest: known[0] ?? { name: request.name, phone: request.phone },
        comment: request.comment,
        price: request.price,
        key: id,
      });
      await client.query(
        `UPDATE booking_requests SET status = 'accepted', booking_id = $3
         WHERE hotel_id = $1 AND id = $2`,
        [hotelId, id, booking.id],
      );
      await writeAudit(client, actor, "request.accept", { entityId: booking.id });
      return booking;
    }),
  );
}

export async function declineRequest(
  actor: Actor,
  { id, reason }: { id: string; reason: string },
): Promise<{ error?: BookingError }> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const { rows } = await client.query<{ from: string; to: string }>(
        `UPDATE booking_requests SET status = 'declined'
         WHERE hotel_id = $1 AND id = $2 AND status = 'new'
         RETURNING arrival AS "from", departure AS "to"`,
        [actor.hotelId, id],
      );
      if (!rows[0]) throw new Refusal("answered");
      await writeAudit(client, actor, "request.decline", {
        entityId: id,
        reason,
        changes: rows[0],
      });
      return {};
    }),
  );
}
