import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { addDays, getToday } from "@/lib/dates";
import { getPool } from "@/lib/db";
import type { Actor } from "@/modules/auth/actor";
import {
  changeBooking,
  closeBooking,
  createBooking,
} from "@/modules/bookings/server/change";
import { getBooking, searchBookings } from "@/modules/bookings/server/bookings";
import {
  endRepair,
  findFreeRooms,
  startRepair,
} from "@/modules/bookings/server/periods";
import { searchGuests } from "@/modules/guests/server/guests";
import { listRooms, retireRoom, setTypePrice } from "@/modules/rooms/server/rooms";

const db = getPool();
const cancelBooking = (who: Actor, id: string, reason: string) =>
  closeBooking(who, id, "cancel", { reason, retention: "0" });
const day = (offset: number) => addDays(getToday(), offset);
let actor: Actor;
let stranger: Actor;
let standard: string;
let rooms: string[];
let lux: string;
let nextRoom = 0;

/** Каждому тесту свой номер, поэтому они идут одновременно. */
const takeRoom = () => rooms[nextRoom++];

beforeAll(async () => {
  const hotels = await db.query(
    `INSERT INTO hotels (slug, name, city, address)
     VALUES ($1, 'Тест', '-', '-'), ($2, 'Чужая', '-', '-') RETURNING id`,
    [randomUUID(), randomUUID()],
  );
  const user = await db.query("SELECT id FROM users WHERE demo_role = 'admin'");
  const userId = user.rows[0].id;
  actor = { hotelId: hotels.rows[0].id, userId, role: "admin" };
  stranger = { hotelId: hotels.rows[1].id, userId, role: "admin" };
  const types = await db.query(
    `INSERT INTO room_types (hotel_id, name, capacity, price)
     VALUES ($1, 'Стандарт', 2, 3000), ($1, 'Люкс', 4, 9000) RETURNING id`,
    [actor.hotelId],
  );
  standard = types.rows[0].id;
  const created = await db.query(
    `INSERT INTO rooms (hotel_id, type_id, name)
     SELECT $1, $2, n::text FROM generate_series(1, 12) n RETURNING id`,
    [actor.hotelId, standard],
  );
  rooms = created.rows.map((row) => row.id);
  const luxRoom = await db.query(
    "INSERT INTO rooms (hotel_id, type_id, name) VALUES ($1, $2, 'L') RETURNING id",
    [actor.hotelId, types.rows[1].id],
  );
  lux = luxRoom.rows[0].id;
});
afterAll(() => db.end());

const book = (roomId: string, from: number, to: number, extra = {}, who = actor) =>
  createBooking(who, {
    roomId,
    from: day(from),
    to: day(to),
    people: 1,
    guest: { name: "Гость", phone: "+996555111222" },
    comment: null,
    key: randomUUID(),
    ...extra,
  });

async function booked(result: ReturnType<typeof book>): Promise<string> {
  const value = await result;
  if ("error" in value) throw new Error(value.error);
  return value.id;
}

test.concurrent("A-1: из одновременных броней одного номера сохраняется ровно одна", async () => {
  const room = takeRoom();
  const results = await Promise.all([
    book(room, 1, 4),
    book(room, 2, 5),
    book(room, 3, 6),
    book(room, 1, 6),
  ]);
  expect(results.filter((result) => "id" in result)).toHaveLength(1);
  expect(results.filter((result) => "error" in result)).toEqual(
    Array(3).fill({ error: "busy" }),
  );
});

test.concurrent("A-1: пересечение запрещает сама база, без проверок в коде", async () => {
  const room = takeRoom();
  await booked(book(room, 1, 4));
  await expect(
    db.query(
      `INSERT INTO room_periods (hotel_id, room_id, period, kind, reason)
       VALUES ($1, $2, daterange($3, $4), 'repair', '-')`,
      [actor.hotelId, room, day(3), day(5)],
    ),
  ).rejects.toMatchObject({ code: "23P01" });
});

test.concurrent("A-2: выезд и заезд в один день", async () => {
  const room = takeRoom();
  await booked(book(room, 1, 3));
  await booked(book(room, 3, 5));
});

test.concurrent("A-3: бронь и ремонт не накладываются", async () => {
  const room = takeRoom();
  const repair = { roomId: room, from: day(1), to: day(3), reason: "Душ" };
  expect(await startRepair(actor, repair)).toEqual({});
  expect(await book(room, 2, 4)).toEqual({ error: "busy" });
  const free = (from: number, to: number) =>
    findFreeRooms(actor.hotelId, { from: day(from), to: day(to), people: 1 });
  expect((await free(2, 4)).some(({ id }) => id === room)).toBe(false);
  expect((await free(3, 4)).some(({ id }) => id === room)).toBe(true);
  await booked(book(room, 3, 4));
  expect(await startRepair(actor, { ...repair, from: day(3), to: day(5) })).toEqual({
    error: "busy",
  });
  const { repairs } = (await listRooms(actor.hotelId)).find((r) => r.id === room)!;
  await endRepair(actor, repairs[0].id);
  await booked(book(room, 1, 3));
});

test.concurrent("A-4 и A-5: отмена освобождает даты, повторная отклоняется", async () => {
  const room = takeRoom();
  const id = await booked(book(room, 1, 4));
  expect(await cancelBooking(actor, id, "Передумал")).toEqual({ id });
  expect(await cancelBooking(actor, id, "Ещё раз")).toEqual({ error: "outdated" });
  expect(
    await changeBooking(actor, id, { roomId: room, from: day(1), to: day(2), people: 1 }),
  ).toEqual({ error: "outdated" });
  await booked(book(room, 1, 4));
});

test.concurrent("A-9 и A-10: повтор не создаёт вторую бронь, отказ не оставляет гостя", async () => {
  const room = takeRoom();
  const key = randomUUID();
  const name = `Повтор ${key}`;
  const extra = { key, guest: { name, phone: "+996555333444" } };
  const [first, second] = await Promise.all([
    book(room, 1, 3, extra),
    book(room, 1, 3, extra),
  ]);
  const id = "id" in first ? first.id : "id" in second ? second.id : "";
  expect(await getBooking(actor.hotelId, id)).toMatchObject({ guestName: name });
  expect(await book(room, 1, 3, extra)).toEqual({ id });
  expect(await searchBookings(actor.hotelId, name)).toHaveLength(1);
  expect(await searchGuests(actor.hotelId, name)).toHaveLength(1);

  const refused = `Отказ ${key}`;
  await book(room, 1, 3, { guest: { name: refused, phone: "+996555333444" } });
  expect(await searchGuests(actor.hotelId, refused)).toHaveLength(0);
});

test.concurrent("A-11: новая цена не меняет бронь; смена категории берёт её цену", async () => {
  const id = await booked(book(takeRoom(), 1, 3));
  await setTypePrice(actor, standard, "3500");
  expect(await getBooking(actor.hotelId, id)).toMatchObject({ total: "6000.00" });

  const change = { from: day(1), to: day(4), people: 1 };
  await changeBooking(actor, id, { ...change, roomId: takeRoom() });
  expect(await getBooking(actor.hotelId, id)).toMatchObject({ total: "9000.00" });
  await changeBooking(actor, id, { ...change, roomId: lux });
  expect(await getBooking(actor.hotelId, id)).toMatchObject({ total: "27000.00" });
});

test.concurrent("A-6: перенос на занятые даты не меняет бронь", async () => {
  const room = takeRoom();
  await booked(book(room, 5, 8));
  const id = await booked(book(room, 1, 3));
  expect(
    await changeBooking(actor, id, { roomId: room, from: day(1), to: day(6), people: 1 }),
  ).toEqual({ error: "busy" });
  expect(await getBooking(actor.hotelId, id)).toMatchObject({ from: day(1), to: day(3) });
});

test.concurrent("правила: прошлое, вместимость, вывод занятого номера", async () => {
  const room = takeRoom();
  expect(await book(room, -1, 2)).toEqual({ error: "past" });
  expect(await book(room, 1, 2, { people: 3 })).toEqual({ error: "capacity" });
  const id = await booked(book(room, 1, 2));
  expect(await retireRoom(actor, room)).toBe(false);
  await cancelBooking(actor, id, "Тест");
  expect(await retireRoom(actor, room)).toBe(true);
  expect(await book(room, 1, 2)).toEqual({ error: "missing" });
});

test.concurrent("A-19: другая гостиница не видит и не меняет чужое", async () => {
  const room = takeRoom();
  const id = await booked(book(room, 1, 3));
  const own = await getBooking(actor.hotelId, id);
  expect(await getBooking(stranger.hotelId, id)).toBeNull();
  expect(await cancelBooking(stranger, id, "-")).toEqual({ error: "missing" });
  expect(await book(room, 4, 5, {}, stranger)).toEqual({ error: "missing" });
  expect(await book(room, 4, 5, { guest: { id: randomUUID() } })).toEqual({
    error: "missing",
  });
  expect(await searchGuests(stranger.hotelId, "Гость")).toEqual([]);
  expect(
    await findFreeRooms(stranger.hotelId, { from: day(1), to: day(2), people: 1 }),
  ).toEqual([]);
  expect(await getBooking(actor.hotelId, id)).toEqual(own);
});
