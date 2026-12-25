import "server-only";
import { createToken, hashToken } from "@/lib/auth/token";
import { getPool, withTransaction } from "@/lib/db";
import { isDemoEnabled } from "@/lib/env/server";
import { writeAudit } from "@/modules/audit/server/audit";

export const SESSION_DAYS = 14;

export type Role = "admin" | "reception";

export type StaffUser = {
  id: string;
  name: string;
  isDemo: boolean;
  /** Открытая гостиница: все данные читаются и меняются только в ней. */
  hotel: { id: string; slug: string; name: string; city: string };
  role: Role;
  hotels: { id: string; name: string; role: Role }[];
};

/** Начинает сессию в первой по алфавиту гостинице; без доступа вернёт null. */
export async function startSession(userId: string): Promise<string | null> {
  const token = createToken();

  return withTransaction(async (client) => {
    await client.query(
      "DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()",
      [userId],
    );
    const { rows } = await client.query<{ hotelId: string }>(
      `INSERT INTO sessions (token_hash, user_id, hotel_id, expires_at)
       SELECT $1, m.user_id, m.hotel_id, now() + make_interval(days => $3)
       FROM hotel_members m
       JOIN hotels h ON h.id = m.hotel_id
       JOIN users u ON u.id = m.user_id AND u.is_active
       WHERE m.user_id = $2 ORDER BY h.name LIMIT 1
       RETURNING hotel_id AS "hotelId"`,
      [hashToken(token), userId, SESSION_DAYS],
    );
    if (!rows[0]) return null;

    await writeAudit(client, { hotelId: rows[0].hotelId, userId }, "login");
    return token;
  });
}

/** Роль и доступ читаются из базы при каждом запросе, а не хранятся в cookie. */
export async function findUser(token: string): Promise<StaffUser | null> {
  const { rows } = await getPool().query<StaffUser>(
    `SELECT u.id, u.name, u.demo_role IS NOT NULL AS "isDemo", m.role,
       json_build_object('id', h.id, 'slug', h.slug, 'name', h.name, 'city', h.city) AS hotel,
       (SELECT json_agg(json_build_object('id', x.id, 'name', x.name,
          'role', mx.role) ORDER BY x.name)
        FROM hotel_members mx JOIN hotels x ON x.id = mx.hotel_id
        WHERE mx.user_id = u.id) AS hotels
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     JOIN hotel_members m ON m.user_id = s.user_id AND m.hotel_id = s.hotel_id
     JOIN hotels h ON h.id = s.hotel_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active
       AND (u.demo_role IS NULL OR $2)`,
    [hashToken(token), isDemoEnabled()],
  );
  return rows[0] ?? null;
}

/** Чужую гостиницу открыть нельзя: условие проверяет доступ. */
export async function openHotel(
  token: string,
  hotelId: string,
): Promise<boolean> {
  const { rowCount } = await getPool().query(
    `UPDATE sessions s SET hotel_id = m.hotel_id
     FROM hotel_members m
     WHERE s.token_hash = $1 AND s.expires_at > now()
       AND m.user_id = s.user_id AND m.hotel_id = $2`,
    [hashToken(token), hotelId],
  );
  return rowCount === 1;
}

export async function endSession(token: string): Promise<void> {
  await getPool().query("DELETE FROM sessions WHERE token_hash = $1", [
    hashToken(token),
  ]);
}
