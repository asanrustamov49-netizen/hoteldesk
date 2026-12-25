import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, expect, test } from "vitest";
import { addDays, getToday } from "@/lib/dates";
import { getPool } from "@/lib/db";
import { listAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { loginByPhone } from "@/modules/auth/server/login";
import { findUser } from "@/modules/auth/server/sessions";
import { getPeriodReport, listTakings } from "@/modules/reports/server/reports";
import { changeStaff, createStaff, listStaff, resetPassword } from "@/modules/staff/server/staff";

const db = getPool();
const phone = () => `+996${String(Math.random()).slice(2, 11).padEnd(9, "1")}`;
let first: string;
let second: string;
let admin: Actor;

async function addAdmin(hotels: string[]): Promise<Actor> {
  const { rows } = await db.query(
    "INSERT INTO users (name, phone, password_hash) VALUES ('Админ', $1, '-') RETURNING id",
    [phone()],
  );
  await db.query(
    "INSERT INTO hotel_members SELECT $1, h, 'admin' FROM unnest($2::uuid[]) h",
    [rows[0].id, hotels],
  );
  return { hotelId: hotels[0], userId: rows[0].id, role: "admin" };
}

beforeEach(async () => {
  const { rows } = await db.query(
    `INSERT INTO hotels (slug, name, city, address)
     VALUES ($1, 'Первая', '-', '-'), ($2, 'Вторая', '-', '-') RETURNING id`,
    [randomUUID(), randomUUID()],
  );
  [first, second] = rows.map((row) => row.id);
  admin = await addAdmin([first]);
});
afterAll(() => db.end());

test("A-16: новый сотрудник входит, отключение и смена пароля закрывают вход сразу", async () => {
  const number = phone();
  const person = { name: "Ресепшен", phone: number, roles: { [first]: "reception", [second]: "admin" } as const };
  const created = await createStaff(admin, person);
  if ("error" in created) throw new Error(created.error);
  expect(await createStaff(admin, person)).toEqual({ error: "phone" });

  const enter = async (password: string) => {
    const result = await loginByPhone(number, password, null);
    return "token" in result ? result.token : null;
  };
  const token = (await enter(created.password))!;
  const user = (await findUser(token))!;
  // Во второй гостинице администратор не работает: роль туда не попала.
  expect(user.hotels).toEqual([{ id: first, name: "Первая", role: "reception" }]);

  const changed = await resetPassword(admin, user.id);
  if ("error" in changed) throw new Error(changed.error);
  expect(await findUser(token)).toBeNull();
  expect(await enter(created.password)).toBeNull();
  const next = (await enter(changed.password))!;
  expect(await changeStaff(admin, user.id, { roles: person.roles, isActive: false })).toEqual({});
  expect(await findUser(next)).toBeNull();
  const { lines } = await listAudit(first, { entityId: user.id });
  expect(lines[0].changes).toEqual({
    role: ["reception", "reception"],
    canEnter: [true, false],
  });
  expect(await enter(changed.password)).toBeNull();
});

test("последнего администратора не убрать, чужим сотрудником не управлять", async () => {
  const both = await addAdmin([first, second]);
  const stay = { roles: { [first]: "admin" } as const, isActive: true };
  expect(await resetPassword(admin, both.userId)).toEqual({ error: "forbidden" });
  expect(await changeStaff(admin, both.userId, { ...stay, isActive: false })).toEqual({ error: "forbidden" });
  expect(await changeStaff(both, both.userId, { roles: { [first]: "admin" }, isActive: true })).toEqual({ error: "lastAdmin" });
  expect(await changeStaff({ ...both, hotelId: second }, admin.userId, stay)).toEqual({ error: "missing" });
  expect(await changeStaff(admin, both.userId, { roles: { [first]: "reception" }, isActive: true })).toEqual({});
  expect(await changeStaff(admin, admin.userId, { roles: { [first]: "reception" }, isActive: true })).toEqual({ error: "lastAdmin" });
  expect(await createStaff({ ...both, hotelId: first }, { name: "Х", phone: phone(), roles: {} })).toEqual({ error: "forbidden" });
});

test("A-17: демо-администратор не меняет сотрудников и не видит настоящих", async () => {
  const { rows } = await db.query(
    `SELECT u.id, m.hotel_id AS "hotelId" FROM users u JOIN hotel_members m ON m.user_id = u.id
     WHERE u.demo_role = 'admin' LIMIT 1`,
  );
  const demo: Actor = { userId: rows[0].id, hotelId: rows[0].hotelId, role: "admin" };
  const real = await addAdmin([demo.hotelId]);
  const refused = { error: "demo" };
  expect(await createStaff(demo, { name: "Х", phone: phone(), roles: { [demo.hotelId]: "admin" } })).toEqual(refused);
  expect(await resetPassword(demo, real.userId)).toEqual(refused);
  expect(await changeStaff(demo, real.userId, { roles: {}, isActive: false })).toEqual(refused);
  expect(await resetPassword(real, demo.userId)).toEqual(refused);
  const seen = await listStaff(demo.hotelId, { isDemo: true });
  expect(seen.every((member) => member.isDemo && !member.phone)).toBe(true);
});

test("отчёт: загрузка без ремонта и отмен, поступления за вычетом возвратов", async () => {
  const today = getToday();
  const day = (offset: number) => addDays(today, offset);
  await db.query(
    `WITH t AS (INSERT INTO room_types (hotel_id, name, capacity, price) VALUES ($1, 'С', 2, 1000) RETURNING id),
     r AS (INSERT INTO rooms (hotel_id, type_id, name) SELECT $1, t.id, n::text FROM t, generate_series(1, 2) n RETURNING id, name),
     g AS (INSERT INTO guests (hotel_id, name, phone) VALUES ($1, 'Г', '+996555111222') RETURNING id)
     INSERT INTO bookings (hotel_id, guest_id, guests_count, status, cancel_reason, created_by, idempotency_key, comment)
     SELECT $1, g.id, 1, s, CASE WHEN s = 'cancelled' THEN '-' END, $2, gen_random_uuid(), r.id
     FROM g, r JOIN unnest(ARRAY['1','2'], ARRAY['checked_in','cancelled']) x (name, s) ON x.name = r.name`,
    [first, admin.userId],
  );
  await db.query(
    `INSERT INTO room_periods (hotel_id, room_id, period, kind, booking_id, price, holds_room, reason)
     SELECT hotel_id, comment::uuid, daterange($2, $3), 'stay', id, 1000, status = 'checked_in', NULL FROM bookings WHERE hotel_id = $1
     UNION ALL SELECT hotel_id, comment::uuid, daterange($4, $5), 'repair', NULL, NULL, true, '-' FROM bookings WHERE hotel_id = $1 AND status = 'cancelled'`,
    [first, day(-2), day(3), day(0), day(5)],
  );
  await db.query(
    `INSERT INTO payments (hotel_id, booking_id, kind, method, amount, created_by, idempotency_key)
     SELECT hotel_id, id, k, 'cash', a, $2, gen_random_uuid()
     FROM bookings, (VALUES ('payment', 3000), ('refund', 500)) v (k, a) WHERE hotel_id = $1 AND status = 'checked_in'`,
    [first, admin.userId],
  );
  // Три дня: 6 ночей в двух номерах, одна на ремонте, продано три.
  expect(await getPeriodReport(first, day(-2), day(0))).toEqual({ available: 5, sold: 3, stay: "3000.00", services: "0" });
  expect(await listTakings(first, today, today)).toEqual([{ day: today, cash: "2500.00", card: "0", transfer: "0", total: "2500.00" }]);
  expect(await listTakings(second, today, today)).toEqual([]);
});
