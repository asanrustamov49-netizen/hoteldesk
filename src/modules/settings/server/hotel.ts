import "server-only";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";

export type HotelSettings = {
  name: string;
  city: string;
  address: string;
  phone: string | null;
  checkIn: string;
  checkOut: string;
};

const select = `SELECT name, city, address, phone,
  to_char(check_in_time, 'HH24:MI') AS "checkIn",
  to_char(check_out_time, 'HH24:MI') AS "checkOut" FROM hotels WHERE id = $1`;

export async function getHotel(hotelId: string): Promise<HotelSettings> {
  const { rows } = await getPool().query<HotelSettings>(select, [hotelId]);
  return rows[0];
}

export async function saveHotel(actor: Actor, next: HotelSettings): Promise<void> {
  await withTransaction(async (client) => {
    const { rows } = await client.query<HotelSettings>(`${select} FOR UPDATE`, [
      actor.hotelId,
    ]);
    await client.query(
      `UPDATE hotels SET name = $2, city = $3, address = $4, phone = $5,
         check_in_time = $6, check_out_time = $7 WHERE id = $1`,
      [
        actor.hotelId,
        next.name,
        next.city,
        next.address,
        next.phone,
        next.checkIn,
        next.checkOut,
      ],
    );
    const keys = Object.keys(next) as (keyof HotelSettings)[];
    await writeAudit(client, actor, "settings.change", {
      changes: Object.fromEntries(keys.map((key) => [key, [rows[0][key], next[key]]])),
    });
  });
}
