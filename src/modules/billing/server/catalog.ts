import "server-only";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";

export type Service = { id: string; name: string; price: string; isActive: boolean };

export async function listServices(hotelId: string): Promise<Service[]> {
  const { rows } = await getPool().query<Service>(
    `SELECT id, name, price, is_active AS "isActive" FROM services
     WHERE hotel_id = $1 ORDER BY is_active DESC, name`,
    [hotelId],
  );
  return rows;
}

/** false — такая услуга уже есть. */
export async function createService(
  actor: Actor,
  { name, price }: { name: string; price: string },
): Promise<boolean> {
  return withTransaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO services (hotel_id, name, price) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING RETURNING id`,
      [actor.hotelId, name, price],
    );
    if (!rows[0]) return false;
    await writeAudit(client, actor, "service.create", {
      entityId: rows[0].id,
      changes: { service: name, price },
    });
    return true;
  });
}

export async function changeService(
  actor: Actor,
  { id, price, isActive }: { id: string; price: string; isActive: boolean },
): Promise<void> {
  await withTransaction(async (client) => {
    const { rows } = await client.query<Service>(
      `SELECT name, price FROM services WHERE hotel_id = $1 AND id = $2 FOR UPDATE`,
      [actor.hotelId, id],
    );
    if (!rows[0]) return;
    await client.query(
      "UPDATE services SET price = $2, is_active = $3 WHERE id = $1",
      [id, price, isActive],
    );
    await writeAudit(client, actor, "service.change", {
      entityId: id,
      changes: { service: rows[0].name, price: [rows[0].price, price], isActive },
    });
  });
}
