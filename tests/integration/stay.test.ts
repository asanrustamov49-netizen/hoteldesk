import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { addDays, getToday } from "@/lib/dates";
import { getPool } from "@/lib/db";
import type { Actor } from "@/modules/auth/actor";
import { getBill } from "@/modules/billing/server/bill";
import { changeService, createService, listServices } from "@/modules/billing/server/catalog";
import { addPayment, addService, voidLine } from "@/modules/billing/server/lines";
import { getBooking, listGuestBookings } from "@/modules/bookings/server/bookings";
import { closeBooking, createBooking } from "@/modules/bookings/server/change";
import {
  checkIn,
  checkOut,
  extendStay,
  moveGuest,
  readNights,
  setNightPrice,
} from "@/modules/bookings/server/stay";
import { listRooms, setClean } from "@/modules/rooms/server/rooms";

const db = getPool();
const day = (offset: number) => addDays(getToday(), offset);
/** Полдень и другие часы Бишкека (UTC+6) через `offset` дней. */
const at = (offset: number, time = "11:00") => new Date(`${day(offset)}T${time}:00+06:00`);
let admin: Actor;
let desk: Actor;
let rooms: string[];
let nextRoom = 0;
const takeRoom = () => rooms[nextRoom++];

beforeAll(async () => {
  const hotel = await db.query(
    "INSERT INTO hotels (slug, name, city, address) VALUES ($1, 'Тест', '-', '-') RETURNING id",
    [randomUUID()],
  );
  const user = await db.query("SELECT id FROM users WHERE demo_role = 'admin'");
  admin = { hotelId: hotel.rows[0].id, userId: user.rows[0].id, role: "admin" };
  desk = { ...admin, role: "reception" };
  const created = await db.query(
    `WITH t AS (INSERT INTO room_types (hotel_id, name, capacity, price)
       VALUES ($1, 'Стандарт', 2, 1000) RETURNING id)
     INSERT INTO rooms (hotel_id, type_id, name)
     SELECT $1, t.id, n::text FROM t, generate_series(1, 24) n RETURNING id`,
    [admin.hotelId],
  );
  rooms = created.rows.map((row) => row.id);
});
afterAll(() => db.end());

const ok = <T extends object>(result: T | { error?: string }): T => {
  if ("error" in result && result.error) throw new Error(result.error);
  return result as T;
};

async function book(roomId: string, from: number, to: number, name = "Гость") {
  const result = await createBooking(desk, {
    roomId,
    from: day(from),
    to: day(to),
    people: 1,
    guest: { name, phone: "+996555111222" },
    comment: null,
    key: randomUUID(),
  });
  return ok<{ id: string }>(result).id;
}
const pay = (bookingId: string, amount: string, kind: "payment" | "refund" = "payment", key = randomUUID()) =>
  addPayment(desk, { bookingId, kind, method: "cash", amount, key });
const bill = async (id: string) => (await getBill(admin.hotelId, id))!;
const parts = async (id: string) =>
  (await readNights(admin.hotelId, id)).map(({ roomId, from, to, price }) => [roomId, from, to, price]);

test.concurrent("A-14, A-12: бронь, предоплата, заселение, услуга, доплата, выселение", async () => {
  const room = takeRoom();
  const id = await book(room, 0, 2);
  const key = randomUUID();
  await Promise.all([pay(id, "500", "payment", key), pay(id, "500", "payment", key)]);
  ok(await checkIn(desk, id));
  expect(await checkIn(desk, id)).toEqual({ error: "outdated" });

  await createService(admin, { name: "Завтрак", price: "350" });
  const [service] = await listServices(admin.hotelId);
  ok(await addService(desk, { bookingId: id, serviceId: service.id, quantity: 2, key: randomUUID() }));
  await changeService(admin, { id: service.id, price: "900", isActive: true });
  expect(await bill(id)).toMatchObject({ stay: "2000.00", charged: "2700.00", paid: "500.00", balance: "2200.00" });

  expect(await checkOut(desk, id, { reason: "хочу" }, at(2))).toEqual({ error: "debt" });
  expect(await checkOut(admin, id, {}, at(2))).toEqual({ error: "debtReason" });
  ok(await pay(id, "2200"));
  ok(await checkOut(desk, id, {}, at(2)));
  const state = async () => (await listRooms(admin.hotelId)).find((r) => r.id === room)!.state;
  expect(await state()).toBe("dirty");
  await setClean(desk, room, true);
  expect(await state()).toBe("free");
});

test.concurrent("A-15: заселение раньше срока, после полуночи и слишком поздно", async () => {
  const id = await book(takeRoom(), 1, 2);
  expect(await checkIn(desk, id, false, at(0))).toEqual({ error: "early" });
  expect(await checkIn(desk, id, false, at(2, "12:00"))).toEqual({ error: "late" });
  ok(await checkIn(desk, id, false, at(2, "00:30")));
});

test.concurrent("заселение: прошлый гость ещё внутри, номер не убран", async () => {
  const room = takeRoom();
  const first = await book(room, 0, 1);
  const second = await book(room, 1, 2);
  ok(await checkIn(desk, first));
  expect(await checkIn(desk, second, false, at(1))).toEqual({ error: "occupied" });
  ok(await pay(first, "1000"));
  ok(await checkOut(desk, first, {}, at(1)));
  expect(await checkIn(desk, second, false, at(1))).toEqual({ error: "dirty" });
  ok(await checkIn(desk, second, true, at(1)));
});

test.concurrent("A-6: продление и переселение сохраняют прошедшие ночи", async () => {
  const [room, other] = [takeRoom(), takeRoom()];
  const id = await book(room, 0, 2);
  await book(room, 3, 5);
  ok(await checkIn(desk, id));
  expect(await extendStay(desk, id, { to: day(4), roomId: room }, at(1))).toEqual({ error: "busy" });
  expect(await parts(id)).toEqual([[room, day(0), day(2), "1000.00"]]);
  ok(await extendStay(desk, id, { to: day(3), roomId: room }, at(1)));
  ok(await extendStay(desk, id, { to: day(5), roomId: other }, at(1)));
  expect(await parts(id)).toEqual([
    [room, day(0), day(3), "1000.00"],
    [other, day(3), day(5), "1000.00"],
  ]);
});

test.concurrent("переселение делит ночи, старый номер надо убрать; цена меняется только вперёд", async () => {
  const [room, other] = [takeRoom(), takeRoom()];
  const id = await book(room, 0, 4);
  ok(await checkIn(desk, id));
  ok(await moveGuest(desk, id, other, at(1)));
  expect((await listRooms(admin.hotelId)).find((r) => r.id === room)!.isClean).toBe(false);
  const price = { price: "700", reason: "Шумно" };
  expect(await setNightPrice(desk, id, price, at(2))).toEqual({ error: "forbidden" });
  ok(await setNightPrice(admin, id, price, at(2)));
  expect(await parts(id)).toEqual([
    [room, day(0), day(1), "1000.00"],
    [other, day(1), day(2), "1000.00"],
    [other, day(2), day(4), "700.00"],
  ]);
  expect((await bill(id)).stay).toBe("3400.00");
});

test.concurrent("A-7: ранний выезд снимает ночи, но не последнюю; лишнее возвращается", async () => {
  const [room, other] = [takeRoom(), takeRoom()];
  const id = await book(room, 0, 5);
  ok(await pay(id, "5000"));
  ok(await checkIn(desk, id));
  ok(await checkOut(desk, id, {}, at(2)));
  expect(await bill(id)).toMatchObject({ stay: "2000.00", balance: "-3000.00" });
  expect(await pay(id, "5000.01", "refund")).toEqual({ error: "refund" });
  ok(await pay(id, "3000", "refund"));
  expect((await bill(id)).balance).toBe("0.00");
  await book(room, 2, 5);

  const same = await book(other, 0, 3);
  ok(await pay(same, "1000"));
  ok(await checkIn(desk, same));
  ok(await checkOut(desk, same));
  expect((await bill(same)).stay).toBe("1000.00");
});

test.concurrent("поздний выезд: ночи, доплата или вовремя", async () => {
  const totals = await Promise.all(
    (["nights", "fee", "onTime"] as const).map(async (overstay) => {
      const id = await book(takeRoom(), 0, 1);
      ok(await checkIn(desk, id));
      expect(await checkOut(admin, id, { reason: "Тест" }, at(3))).toEqual({ error: "overstay" });
      ok(await checkOut(admin, id, { overstay, fee: "400", reason: "Тест" }, at(3)));
      return (await bill(id)).charged;
    }),
  );
  expect(totals).toEqual(["3000.00", "1400.00", "1000.00"]);
});

test.concurrent("A-4, A-7: незаезд и отмена с удержанием освобождают даты", async () => {
  const room = takeRoom();
  const id = await book(room, 0, 3);
  ok(await pay(id, "1000"));
  const close = { reason: "Не приехал", retention: "400" };
  expect(await closeBooking(desk, id, "noShow", close)).toEqual({ error: "notLate" });
  expect(await closeBooking(desk, id, "cancel", { ...close, retention: "3000.01" })).toEqual({ error: "retention" });
  ok(await closeBooking(desk, id, "noShow", close, at(1)));
  expect(await bill(id)).toMatchObject({ charged: "400.00", balance: "-600.00" });
  expect(await checkIn(desk, id)).toEqual({ error: "outdated" });
  await book(room, 0, 3);
});

test.concurrent("аннулирует только администратор, один раз и не ниже нуля", async () => {
  const id = await book(takeRoom(), 0, 1);
  ok(await pay(id, "600"));
  ok(await pay(id, "300", "refund"));
  const [payment, refund] = (await bill(id)).payments;
  const line = { bookingId: id, what: "payment" as const, reason: "Ошибка" };
  expect(await voidLine(desk, { ...line, lineId: refund.id })).toEqual({ error: "forbidden" });
  expect(await voidLine(admin, { ...line, lineId: payment.id })).toEqual({ error: "refund" });
  ok(await voidLine(admin, { ...line, lineId: refund.id }));
  expect(await voidLine(admin, { ...line, lineId: refund.id })).toEqual({ error: "voided" });
  expect(await bill(id)).toMatchObject({ paid: "600.00", payments: [{}, { voidReason: "Ошибка" }] });
});

test.concurrent("A-13, A-19: история гостя верна, чужая гостиница счёт не видит", async () => {
  const id = await book(takeRoom(), 0, 2);
  const booking = (await getBooking(admin.hotelId, id))!;
  await createBooking(desk, {
    roomId: takeRoom(),
    from: day(5),
    to: day(6),
    people: 1,
    guest: { id: booking.guestId },
    comment: null,
    key: randomUUID(),
    checkIn: false,
  });
  const history = await listGuestBookings(admin.hotelId, booking.guestId);
  expect(history.map((line) => line.total)).toEqual(["1000.00", "2000.00"]);

  const stranger = { ...admin, hotelId: randomUUID() };
  expect(await getBill(stranger.hotelId, id)).toBeNull();
  const refused = { error: "missing" };
  expect(await checkIn(stranger, id)).toEqual(refused);
  expect(await addPayment(stranger, { bookingId: id, kind: "payment", method: "cash", amount: "1", key: randomUUID() })).toEqual(refused);
});
