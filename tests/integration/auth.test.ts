import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { hashPassword } from "@/lib/auth/password";
import { getPool } from "@/lib/db";
import { listAudit } from "@/modules/audit/server/audit";
import { loginAsDemo, loginByPhone } from "@/modules/auth/server/login";
import { endSession, findUser, openHotel } from "@/modules/auth/server/sessions";

const db = getPool();
const PHONE = "+996555000001";
const PASSWORD = "test-password";
const passwordHash = hashPassword(PASSWORD);
let userId: string;
let archa: string;
let tolkun: string;

beforeEach(async () => {
  vi.stubEnv("DEMO_LOGIN", "true");
  // Одним запросом: до удалённой базы каждый круг занимает сотни миллисекунд.
  await db.query(
    `TRUNCATE hotels, users, login_attempts CASCADE; ${await readFile("db/seeds/demo.sql", "utf8")}`,
  );
  const hotels = await db.query("SELECT id FROM hotels ORDER BY slug");
  [archa, tolkun] = hotels.rows.map((row) => row.id);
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
  expect(await listAudit(archa)).toHaveLength(1);
  expect(await listAudit(tolkun)).toHaveLength(0);
});

test("без DEMO_LOGIN демо-вход и открытые демо-сессии не работают", async () => {
  const token = await enter(loginAsDemo("admin", null));
  vi.stubEnv("DEMO_LOGIN", "");
  expect(await loginAsDemo("admin", null)).toEqual({ error: "wrong" });
  expect(await findUser(token)).toBeNull();
});
