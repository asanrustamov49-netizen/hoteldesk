import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { addDays, getToday } from "@/lib/dates";
import { getPool } from "@/lib/db";
import type { Actor } from "@/modules/auth/actor";
import { getBooking } from "@/modules/bookings/server/bookings";
import { getNoticeKey, listNotices, pickUrgent } from "@/modules/desk/server/notices";
import { listOffers } from "@/modules/requests/server/offers";
import {
  acceptRequest,
  createRequest,
  declineRequest,
  listRequests,
} from "@/modules/requests/server/requests";

const db = getPool();
const day = (offset: number) => addDays(getToday(), offset);
let actor: Actor;
let stranger: Actor;

beforeAll(async () => {
  const hotels = await db.query(
    `INSERT INTO hotels (slug, name, city, address)
     VALUES ($1, 'Тест', '-', '-'), ($2, 'Чужая', '-', '-') RETURNING id`,
    [randomUUID(), randomUUID()],
  );
  const user = await db.query("SELECT id FROM users WHERE demo_role = 'admin'");
  const as = (index: number): Actor => ({
    hotelId: hotels.rows[index].id,
    userId: user.rows[0].id,
    role: "admin",
  });
  [actor, stranger] = [as(0), as(1)];
});
afterAll(() => db.end());

/** Каждому тесту своя категория с нужным числом номеров. */
async function addType(rooms: number) {
  const { rows } = await db.query(
    `WITH t AS (INSERT INTO room_types (hotel_id, name, capacity, price)
       VALUES ($1, $2, 2, 3000) RETURNING id)
     INSERT INTO rooms (hotel_id, type_id, name)
     SELECT $1, t.id, substr(gen_random_uuid()::text, 1, 12) FROM t, generate_series(1, $3)
     RETURNING type_id AS id`,
    [actor.hotelId, randomUUID(), rooms],
  );
  return rows[0].id as string;
}

const phone = () => `+99670${Math.random().toFixed(7).slice(2)}`;
const send = (typeId: string, extra = {}, ip: string | null = null) =>
  createRequest(
    {
      typeId,
      from: day(1),
      to: day(3),
      people: 2,
      price: "3000.00",
      name: "Гость сайта",
      phone: phone(),
      comment: null,
      key: randomUUID(),
      ...extra,
    },
    ip,
  );
const findId = async (sent: Awaited<ReturnType<typeof send>>) => {
  if ("error" in sent) throw new Error(sent.error);
  return (await listRequests(actor.hotelId)).find((line) => line.number === sent.number)!.id;
};

test.concurrent("заявка не занимает номер, а подтверждение создаёт бронь по обещанной цене", async () => {
  const type = await addType(1);
  const key = randomUUID();
  const number = phone();
  const sent = await send(type, { key, phone: number });
  expect(await send(type, { key, phone: number })).toEqual(sent);
  const stay = { from: day(1), to: day(3), people: 2 };
  const free = async () =>
    (await listOffers(actor.hotelId, stay)).find(({ id }) => id === type)?.free;
  expect(await free()).toBe(1);

  await db.query("UPDATE room_types SET price = 9999 WHERE id = $1", [type]);
  const id = await findId(sent);
  // Двое нажали одновременно: бронь одна.
  const answers = await Promise.all([acceptRequest(actor, id), acceptRequest(actor, id)]);
  const booking = answers.find((answer) => "id" in answer) as { id: string };
  expect(answers).toContainEqual({ error: "answered" });
  expect(await getBooking(actor.hotelId, booking.id)).toMatchObject({
    total: "6000.00",
    guestName: "Гость сайта",
    status: "booked",
  });
  expect(await free()).toBe(0);
});

test.concurrent("на последний номер подтверждается только одна заявка", async () => {
  const type = await addType(1);
  const ids = await Promise.all((await Promise.all([send(type), send(type)])).map(findId));
  const answers = await Promise.all(ids.map((id) => acceptRequest(actor, id)));
  expect(answers.filter((answer) => "id" in answer)).toHaveLength(1);
  expect(await send(type)).toEqual({ error: "gone" });
});

test.concurrent("прошлое, лишние гости, старая цена и чужая категория не проходят", async () => {
  const type = await addType(2);
  expect(await send(type, { from: day(-1) })).toEqual({ error: "past" });
  expect(await send(type, { people: 3 })).toEqual({ error: "gone" });
  expect(await send(type, { price: "1.00" })).toEqual({ error: "price" });
  expect(await send(randomUUID())).toEqual({ error: "gone" });
});

test.concurrent("поток заявок с одного телефона и адреса останавливается", async () => {
  const type = await addType(2);
  const same = phone();
  const byPhone = await Promise.all(Array.from({ length: 5 }, () => send(type, { phone: same })));
  expect(byPhone.filter((sent) => "number" in sent)).toHaveLength(3);
  const ip = randomUUID();
  const byIp = await Promise.all(Array.from({ length: 12 }, () => send(type, {}, ip)));
  expect(byIp.filter((sent) => "number" in sent)).toHaveLength(10);
});

test.concurrent("чужая гостиница не видит заявку и не отвечает на неё", async () => {
  const id = await findId(await send(await addType(1)));
  expect(await listRequests(stranger.hotelId)).toEqual([]);
  expect(await acceptRequest(stranger, id)).toEqual({ error: "answered" });
  expect(await declineRequest(stranger, { id, reason: "-" })).toEqual({ error: "answered" });
  expect(await declineRequest(actor, { id, reason: "Нет мест" })).toEqual({});
  expect(await acceptRequest(actor, id)).toEqual({ error: "answered" });
});

test.concurrent("уведомление о заявке видит только своя гостиница, после ответа его сменяет заезд", async () => {
  const id = await findId(await send(await addType(1), { from: day(0), to: day(1) }));
  const before = await listNotices(actor.hotelId);
  expect(pickUrgent(before)).toContainEqual(expect.objectContaining({ kind: "request", id }));
  expect(getNoticeKey(before)).toContain(id);
  expect(getNoticeKey(before)).not.toContain("Гость");
  expect(await listNotices(stranger.hotelId)).toEqual([]);

  const booking = (await acceptRequest(actor, id)) as { id: string };
  const after = await listNotices(actor.hotelId);
  expect(after.some((notice) => notice.id === id)).toBe(false);
  expect(after.find((notice) => notice.id === booking.id)?.kind).toBe("arrival");
  expect(pickUrgent(after).some((notice) => notice.id === booking.id)).toBe(false);
});
