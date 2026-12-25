import "server-only";
import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import { hashPassword } from "@/lib/auth/password";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import type { Role } from "@/modules/auth/server/sessions";

export const staffErrors = {
  demo: "В демо сотрудников можно только смотреть.",
  forbidden: "Этим сотрудником управляет и другая гостиница. Нужен её администратор.",
  phone: "Сотрудник с таким телефоном уже есть.",
  lastAdmin: "Это последний администратор гостиницы. Сначала назначьте другого.",
  noHotel: "Выберите роль хотя бы в одной гостинице.",
  missing: "Сотрудник не найден. Обновите страницу.",
} as const;
export type StaffError = keyof typeof staffErrors;

class StaffRefusal extends Error {
  constructor(readonly code: StaffError) {
    super(code);
  }
}

async function orStaffError<Result>(work: () => Promise<Result>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof StaffRefusal) return { error: error.code };
    throw error;
  }
}

export type StaffMember = {
  id: string;
  name: string;
  phone: string | null;
  isActive: boolean;
  isDemo: boolean;
  roles: Record<string, Role>;
};

/** Посетитель демо не видит настоящих сотрудников и их телефоны. */
export async function listStaff(
  hotelId: string,
  viewer: { isDemo: boolean },
): Promise<StaffMember[]> {
  const { rows } = await getPool().query<StaffMember>(
    `SELECT u.id, u.name, u.phone, u.is_active AS "isActive",
       u.demo_role IS NOT NULL AS "isDemo",
       (SELECT json_object_agg(x.hotel_id, x.role) FROM hotel_members x
        WHERE x.user_id = u.id) AS roles
     FROM hotel_members m JOIN users u ON u.id = m.user_id
     WHERE m.hotel_id = $1 AND (NOT $2 OR u.demo_role IS NOT NULL)
     ORDER BY u.is_active DESC, u.name`,
    [hotelId, viewer.isDemo],
  );
  return rows;
}

const createPassword = () => randomBytes(9).toString("base64url");

/** Гостиницы, где действующий сотрудник — администратор. По порядку id. */
async function lockOwnHotels(client: PoolClient, actor: Actor): Promise<string[]> {
  const { rows } = await client.query<{ id: string; isDemo: boolean }>(
    `SELECT h.id, u.demo_role IS NOT NULL AS "isDemo"
     FROM hotels h JOIN hotel_members m ON m.hotel_id = h.id AND m.role = 'admin'
     JOIN users u ON u.id = m.user_id
     WHERE m.user_id = $1 ORDER BY h.id FOR UPDATE OF h`,
    [actor.userId],
  );
  if (rows.some((row) => row.isDemo)) throw new StaffRefusal("demo");
  if (!rows.some((row) => row.id === actor.hotelId)) throw new StaffRefusal("forbidden");
  return rows.map((row) => row.id);
}

/** Сотрудник открытой гостиницы; демо-сотрудников не меняет никто. */
async function lockMember(client: PoolClient, actor: Actor, id: string) {
  const { rows } = await client.query<{ isDemo: boolean; hotels: string[] }>(
    `SELECT u.demo_role IS NOT NULL AS "isDemo",
       (SELECT array_agg(x.hotel_id::text) FROM hotel_members x
        WHERE x.user_id = u.id) AS hotels
     FROM users u JOIN hotel_members m ON m.user_id = u.id AND m.hotel_id = $1
     WHERE u.id = $2 FOR UPDATE OF u`,
    [actor.hotelId, id],
  );
  if (!rows[0]) throw new StaffRefusal("missing");
  if (rows[0].isDemo) throw new StaffRefusal("demo");
  return rows[0].hotels;
}

/** Демо-администраторы не в счёт: управлять сотрудниками они не могут. */
async function keepAdmins(client: PoolClient, hotels: string[]) {
  const { rowCount } = await client.query(
    `SELECT 1 FROM unnest($1::uuid[]) h (id) WHERE NOT EXISTS (
       SELECT 1 FROM hotel_members m JOIN users u ON u.id = m.user_id
       WHERE m.hotel_id = h.id AND m.role = 'admin' AND u.is_active
         AND u.demo_role IS NULL)`,
    [hotels],
  );
  if (rowCount) throw new StaffRefusal("lastAdmin");
}

export type Roles = Record<string, Role | null>;

async function readRoles(client: PoolClient, userId: string): Promise<Roles> {
  const { rows } = await client.query<{ hotelId: string; role: Role }>(
    `SELECT hotel_id AS "hotelId", role FROM hotel_members WHERE user_id = $1`,
    [userId],
  );
  return Object.fromEntries(rows.map(({ hotelId, role }) => [hotelId, role]));
}

async function setRoles(client: PoolClient, own: string[], userId: string, roles: Roles) {
  for (const hotelId of own) {
    const role = roles[hotelId] ?? null;
    await client.query(
      role
        ? `INSERT INTO hotel_members (user_id, hotel_id, role) VALUES ($1, $2, $3)
           ON CONFLICT (user_id, hotel_id) DO UPDATE SET role = excluded.role`
        : "DELETE FROM hotel_members WHERE user_id = $1 AND hotel_id = $2",
      role ? [userId, hotelId, role] : [userId, hotelId],
    );
  }
  const { rowCount } = await client.query(
    "SELECT 1 FROM hotel_members WHERE user_id = $1",
    [userId],
  );
  if (!rowCount) throw new StaffRefusal("noHotel");
}

/** Пароль придумывает система и показывает один раз. */
export async function createStaff(
  actor: Actor,
  { name, phone, roles }: { name: string; phone: string; roles: Roles },
): Promise<{ password: string } | { error: StaffError }> {
  const password = createPassword();
  const hash = await hashPassword(password);
  return orStaffError(() =>
    withTransaction(async (client) => {
      const own = await lockOwnHotels(client, actor);
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO users (name, phone, password_hash) VALUES ($1, $2, $3)
         ON CONFLICT (phone) DO NOTHING RETURNING id`,
        [name, phone, hash],
      );
      if (!rows[0]) throw new StaffRefusal("phone");
      await setRoles(client, own, rows[0].id, roles);
      for (const hotelId of own) {
        const role = roles[hotelId];
        if (!role) continue;
        await writeAudit(client, { ...actor, hotelId }, "staff.create", {
          entityId: rows[0].id,
          changes: { role },
        });
      }
      return { password };
    }),
  );
}

/** Отключённый сотрудник теряет доступ сразу, вместе со всеми сессиями. */
export async function changeStaff(
  actor: Actor,
  id: string,
  { roles, isActive }: { roles: Roles; isActive: boolean },
): Promise<{ error?: StaffError }> {
  return orStaffError(() =>
    withTransaction(async (client) => {
      const own = await lockOwnHotels(client, actor);
      const hotels = await lockMember(client, actor, id);
      const before = await readRoles(client, id);
      const { rows } = await client.query<{ isActive: boolean }>(
        `SELECT is_active AS "isActive" FROM users WHERE id = $1`,
        [id],
      );
      if (rows[0].isActive !== isActive) {
        if (!hotels.every((hotel) => own.includes(hotel))) {
          throw new StaffRefusal("forbidden");
        }
        await client.query("UPDATE users SET is_active = $2 WHERE id = $1", [id, isActive]);
      }
      if (!isActive) await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
      await setRoles(client, own, id, roles);
      await keepAdmins(client, own);
      // Запись — в журнал каждой гостиницы, которой касается изменение.
      for (const hotelId of own) {
        const role = [before[hotelId] ?? null, roles[hotelId] ?? null];
        const canEnter = [rows[0].isActive, isActive];
        const isMember = role[0] || role[1];
        if (role[0] === role[1] && !(isMember && canEnter[0] !== canEnter[1])) continue;
        await writeAudit(client, { ...actor, hotelId }, "staff.change", {
          entityId: id,
          changes: { role, canEnter },
        });
      }
      return {};
    }),
  );
}

export async function resetPassword(
  actor: Actor,
  id: string,
): Promise<{ password: string } | { error: StaffError }> {
  const password = createPassword();
  const hash = await hashPassword(password);
  return orStaffError(() =>
    withTransaction(async (client) => {
      const own = await lockOwnHotels(client, actor);
      const hotels = await lockMember(client, actor, id);
      if (!hotels.every((hotel) => own.includes(hotel))) {
        throw new StaffRefusal("forbidden");
      }
      await client.query("UPDATE users SET password_hash = $2 WHERE id = $1", [id, hash]);
      await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
      await writeAudit(client, actor, "staff.password", { entityId: id });
      return { password };
    }),
  );
}
