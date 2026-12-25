import "server-only";
import { verifyPassword } from "@/lib/auth/password";
import { getPool } from "@/lib/db";
import { isDemoEnabled } from "@/lib/env/server";
import { startSession, type Role } from "./sessions";

const WINDOW_MINUTES = 15;
const MAX_PER_PHONE = 10;
const MAX_PER_IP = 50;

export type LoginResult = { token: string } | { error: "wrong" | "limited" };

/** Сначала записывает попытку, потом считает: параллельные запросы не проскочат. */
async function isLimited(phone: string | null, ip: string | null) {
  const db = getPool();
  await db.query(
    "DELETE FROM login_attempts WHERE created_at < now() - make_interval(mins => $1)",
    [WINDOW_MINUTES],
  );
  await db.query("INSERT INTO login_attempts (phone, ip) VALUES ($1, $2)", [
    phone,
    ip,
  ]);
  const { rows } = await db.query<{ byPhone: number; byIp: number }>(
    `SELECT count(*) FILTER (WHERE phone = $1)::int AS "byPhone",
       count(*) FILTER (WHERE ip = $2)::int AS "byIp"
     FROM login_attempts WHERE phone = $1 OR ip = $2`,
    [phone, ip],
  );
  return rows[0].byPhone > MAX_PER_PHONE || rows[0].byIp > MAX_PER_IP;
}

/** Неверный телефон, пароль и отключённый сотрудник отвечают одинаково. */
export async function loginByPhone(
  phone: string,
  password: string,
  ip: string | null,
): Promise<LoginResult> {
  if (await isLimited(phone, ip)) return { error: "limited" };

  const { rows } = await getPool().query<{ id: string; hash: string }>(
    `SELECT id, password_hash AS hash FROM users
     WHERE phone = $1 AND is_active`,
    [phone],
  );
  const matches = await verifyPassword(password, rows[0]?.hash);
  if (!rows[0] || !matches) return { error: "wrong" };

  const token = await startSession(rows[0].id);
  if (!token) return { error: "wrong" };

  await getPool().query("DELETE FROM login_attempts WHERE phone = $1", [phone]);
  return { token };
}

export async function loginAsDemo(
  role: Role,
  ip: string | null,
): Promise<LoginResult> {
  if (!isDemoEnabled()) return { error: "wrong" };
  if (await isLimited(null, ip)) return { error: "limited" };

  const { rows } = await getPool().query<{ id: string }>(
    "SELECT id FROM users WHERE demo_role = $1",
    [role],
  );
  const token = rows[0] && (await startSession(rows[0].id));
  return token ? { token } : { error: "wrong" };
}
