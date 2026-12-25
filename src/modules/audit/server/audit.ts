import "server-only";
import type { PoolClient } from "pg";
import { getPool } from "@/lib/db";

export type AuditAction = "login";

/** Пишется в той же транзакции, что и само изменение. */
export async function writeAudit(
  client: PoolClient,
  entry: { hotelId: string; userId: string; action: AuditAction },
): Promise<void> {
  await client.query(
    "INSERT INTO audit_log (hotel_id, user_id, action) VALUES ($1, $2, $3)",
    [entry.hotelId, entry.userId, entry.action],
  );
}

export type AuditLine = {
  id: string;
  action: AuditAction;
  userName: string;
  at: Date;
};

export async function listAudit(hotelId: string): Promise<AuditLine[]> {
  const { rows } = await getPool().query<AuditLine>(
    `SELECT a.id, a.action, u.name AS "userName", a.created_at AS at
     FROM audit_log a JOIN users u ON u.id = a.user_id
     WHERE a.hotel_id = $1 ORDER BY a.id DESC LIMIT 50`,
    [hotelId],
  );
  return rows;
}
