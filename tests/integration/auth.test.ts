import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { getPool } from "@/lib/db";
import { listAudit } from "@/modules/audit/server/audit";
import { loginAsDemo, loginByPhone } from "@/modules/auth/server/login";
import { resetDemo } from "@/modules/demo/server/reset";
import { endSession, findUser, openHotel } from "@/modules/auth/server/sessions";

const db = getPool();
let PHONE: string;
const PASSWORD = "test-password";
const passwordHash = hashPassword(PASSWORD);
let userId: string;
let archa: string;
let tolkun: string;

beforeEach(async () => {
  vi.stubEnv("DEMO_LOGIN", "true");
  const hotels = await db.query("SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun') ORDER BY slug");
  [archa, tolkun] = hotels.rows.map((row) => row.id);
  PHONE = `+996${String(Date.now()).slice(-9)}`;
  const user = await db.query(
    "INSERT INTO users (name, phone, password_hash) VALUES ('Тест', $1, $2) RETURNING id",
    [PHONE, await passwordHash],
  );
  userId = user.rows[0].id;
  await db.query(
    "INSERT INTO hotel_members VALUES ($1, $2, 'admin'), ($1, $3, 'reception')",
    [userId, archa, tolkun],
  );
});
afterAll(() => db.end());

async function enter(login: ReturnType<typeof loginAsDemo>) {
  const result = await login;
  if ("error" in result) throw new Error(result.error);
  return result.token;
}

test("вход по телефону, роль своя в каждой гостинице, выход", async () => {
  const token = await enter(loginByPhone(PHONE, PASSWORD, null));
  expect(await findUser(token)).toMatchObject({
    id: userId,
    role: "admin",
    hotel: { name: "Арча" },
  });
  expect(await openHotel(token, tolkun)).toBe(true);
  expect(await findUser(token)).toMatchObject({
    role: "reception",
    hotel: { name: "Толкун" },
  });
  await endSession(token);
  expect(await findUser(token)).toBeNull();
});

test("неверный пароль и неизвестный телефон отвечают одинаково", async () => {
  expect(await loginByPhone(PHONE, "wrong", null)).toEqual({ error: "wrong" });
  expect(await loginByPhone("+996555000009", PASSWORD, null)).toEqual({
    error: "wrong",
  });
});

test("после десяти попыток вход закрывается даже с верным паролем", async () => {
  await db.query(
    "INSERT INTO login_attempts (phone) SELECT $1 FROM generate_series(1, 10)",
    [PHONE],
  );
  expect(await loginByPhone(PHONE, PASSWORD, null)).toEqual({
    error: "limited",
  });
});

test("отключение и потеря гостиницы сразу закрывают доступ", async () => {
  const first = await enter(loginByPhone(PHONE, PASSWORD, null));
  await db.query("DELETE FROM hotel_members WHERE user_id = $1 AND hotel_id = $2", [userId, archa]);
  expect(await findUser(first)).toBeNull();

  const second = await enter(loginByPhone(PHONE, PASSWORD, null));
  await db.query("UPDATE users SET is_active = false WHERE id = $1", [userId]);
  expect(await findUser(second)).toBeNull();
  expect(await loginByPhone(PHONE, PASSWORD, null)).toEqual({ error: "wrong" });
});

test("ресепшен «Арчи» не открывает «Толкун», журналы раздельные", async () => {
  const token = await enter(loginAsDemo("reception", null));
  expect(await openHotel(token, tolkun)).toBe(false);
  expect(await findUser(token)).toMatchObject({
    role: "reception",
    hotel: { id: archa },
    hotels: [{ id: archa }],
  });
  const names = async (hotelId: string) =>
    (await listAudit(hotelId)).lines.map((line) => line.userName);
  expect(await names(archa)).toContain("Нурлан Демо");
  expect(await names(tolkun)).not.toContain("Нурлан Демо");
});

test("без DEMO_LOGIN демо-вход и открытые демо-сессии не работают", async () => {
  const token = await enter(loginAsDemo("admin", null));
  vi.stubEnv("DEMO_LOGIN", "");
  expect(await loginAsDemo("admin", null)).toEqual({ error: "wrong" });
  expect(await findUser(token)).toBeNull();
});

test("A-17: демо восстанавливается только с секретом и не трогает другие гостиницы", async () => {
  const other = await db.query(
    "INSERT INTO hotels (slug, name, city, address) VALUES (gen_random_uuid(), 'Своя', '-', '-') RETURNING id",
  );
  await db.query("INSERT INTO services (hotel_id, name, price) VALUES ($1, 'Лишняя', 1), ($2, 'Своя', 1)", [
    archa,
    other.rows[0].id,
  ]);
  await db.query(
    "INSERT INTO hotel_members SELECT id, $1, 'admin' FROM users WHERE demo_role = 'admin'",
    [other.rows[0].id],
  );
  expect(await resetDemo("Bearer ")).toBe("forbidden");
  vi.stubEnv("CRON_SECRET", "secret");
  expect(await resetDemo(null)).toBe("forbidden");
  expect(await resetDemo("Bearer wrong")).toBe("forbidden");
  vi.stubEnv("DEMO_LOGIN", "");
  expect(await resetDemo("Bearer secret")).toBe("off");
  vi.stubEnv("DEMO_LOGIN", "true");
  expect(await resetDemo("Bearer secret")).toBe("done");

  const { rows } = await db.query(
    `SELECT (SELECT count(*)::int FROM services WHERE name IN ('Лишняя', 'Своя') AND hotel_id IN ($1, $2)) AS services,
       (SELECT count(DISTINCT status)::int FROM bookings WHERE hotel_id = $1) AS statuses,
       (SELECT count(*)::int FROM booking_bills WHERE hotel_id = $1 AND balance < 0) AS overpaid`,
    [archa, other.rows[0].id],
  );
  expect(rows[0]).toEqual({ services: 1, statuses: 5, overpaid: 0 });

  // Демо-сотрудник не должен попасть в настоящую гостиницу той же базы.
  const members = await db.query(
    `SELECT u.demo_role AS role, h.slug FROM hotel_members m
     JOIN users u ON u.id = m.user_id JOIN hotels h ON h.id = m.hotel_id
     WHERE u.demo_role IS NOT NULL ORDER BY 1, 2`,
  );
  expect(members.rows).toEqual([
    { role: "admin", slug: "archa" },
    { role: "admin", slug: "tolkun" },
    { role: "reception", slug: "archa" },
  ]);
});
