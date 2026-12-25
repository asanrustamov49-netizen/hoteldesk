import "server-only";
import type { PoolClient } from "pg";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";

export type Guest = {
  id: string;
  name: string;
  phone: string;
  note: string | null;
  stays: number;
};

const columns = `g.id, g.name, g.phone, g.note,
  (SELECT count(*)::int FROM bookings b WHERE b.guest_id = g.id
     AND b.status IN ('checked_in', 'checked_out')) AS stays`;

export const GUESTS_PER_PAGE = 30;

export async function listGuests(hotelId: string, page: number) {
  const { rows } = await getPool().query<Guest>(
    `SELECT ${columns} FROM guests g WHERE g.hotel_id = $1
     ORDER BY g.name, g.id LIMIT $2 OFFSET $3`,
    [hotelId, GUESTS_PER_PAGE + 1, (page - 1) * GUESTS_PER_PAGE],
  );
  return { guests: rows.slice(0, GUESTS_PER_PAGE), hasMore: rows.length > GUESTS_PER_PAGE };
}

/** Ищет по части имени или по цифрам телефона; «0555…» находит «+996555…». */
export async function searchGuests(
  hotelId: string,
  text: string,
): Promise<Guest[]> {
  const digits = text.replace(/\D/g, "").replace(/^0/, "");
  const { rows } = await getPool().query<Guest>(
    `SELECT ${columns} FROM guests g
     WHERE g.hotel_id = $1 AND (
       strpos(lower(g.name), lower($2)) > 0
       OR (length($3) >= 3 AND strpos(g.phone, $3) > 0))
     ORDER BY g.name, g.id LIMIT 6`,
    [hotelId, text, digits],
  );
  return rows;
}

export async function getGuest(
  hotelId: string,
  id: string,
): Promise<Guest | null> {
  const { rows } = await getPool().query<Guest>(
    `SELECT ${columns} FROM guests g WHERE g.hotel_id = $1 AND g.id = $2`,
    [hotelId, id],
  );
  return rows[0] ?? null;
}

export type GuestInput = { name: string; phone: string };

export async function addGuest(
  client: PoolClient,
  hotelId: string,
  { name, phone }: GuestInput,
): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO guests (hotel_id, name, phone) VALUES ($1, $2, $3) RETURNING id`,
    [hotelId, name, phone],
  );
  return rows[0].id;
}

export async function updateGuest(
  actor: Actor,
  id: string,
  guest: GuestInput & { note: string | null },
): Promise<void> {
  await withTransaction(async (client) => {
    const { rowCount } = await client.query(
      `UPDATE guests SET name = $3, phone = $4, note = $5
       WHERE hotel_id = $1 AND id = $2`,
      [actor.hotelId, id, guest.name, guest.phone, guest.note],
    );
    if (rowCount) await writeAudit(client, actor, "guest.change", { entityId: id });
  });
}
