import "server-only";
import type { PoolClient } from "pg";
import { getPool } from "@/lib/db";
import type { Actor } from "@/modules/auth/actor";
import type { AuditAction } from "../actions-list";

type AuditDetails = {
  entityId?: string;
  reason?: string;
  /** Без имён и телефонов: журнал не меняется, стереть их было бы нельзя. */
  changes?: Record<string, unknown>;
};

/** Пишется в той же транзакции, что и само изменение. */
export async function writeAudit(
  client: PoolClient,
  actor: Actor,
  action: AuditAction,
  { entityId, reason, changes }: AuditDetails = {},
): Promise<void> {
  await client.query(
    `INSERT INTO audit_log (hotel_id, user_id, action, entity_id, reason, changes)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [actor.hotelId, actor.userId, action, entityId, reason, changes],
  );
}

export type AuditLine = {
  id: string;
  action: AuditAction;
  userName: string;
  reason: string | null;
  /** Номер брони или комнаты, если действие к ним относится. */
  subject: string | null;
  at: Date;
};

export async function listAudit(
  hotelId: string,
  entityId: string | null = null,
): Promise<AuditLine[]> {
  const { rows } = await getPool().query<AuditLine>(
    `SELECT a.id, a.action, a.reason, u.name AS "userName", a.created_at AS at,
       coalesce('бронь ' || b.number, 'номер ' || r.name, t.name) AS subject
     FROM audit_log a
     JOIN users u ON u.id = a.user_id
     LEFT JOIN bookings b ON b.hotel_id = a.hotel_id AND b.id::text = a.entity_id
     LEFT JOIN rooms r ON r.hotel_id = a.hotel_id AND r.id::text = a.entity_id
     LEFT JOIN room_types t ON t.hotel_id = a.hotel_id AND t.id::text = a.entity_id
     WHERE a.hotel_id = $1 AND ($2::text IS NULL OR a.entity_id = $2)
     ORDER BY a.id DESC LIMIT 50`,
    [hotelId, entityId],
  );
  return rows;
}
