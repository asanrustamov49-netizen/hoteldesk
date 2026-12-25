import "server-only";
import type { PoolClient } from "pg";
import { getToday } from "@/lib/dates";
import { getPool, withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";

export type RoomState = "live" | "repair" | "dirty" | "free";

export type Room = {
  id: string;
  name: string;
  floor: number | null;
  typeId: string;
  isClean: boolean;
  state: RoomState;
  repairs: { id: string; from: string; to: string; reason: string }[];
};

export type RoomType = {
  id: string;
  name: string;
  capacity: number;
  price: string;
  description: string | null;
};

/** Занятость нигде не хранится, а вычисляется по проживаниям и ремонтам. */
export async function listRooms(hotelId: string): Promise<Room[]> {
  const { rows } = await getPool().query<Room>(
    `SELECT r.id, r.name, r.floor, r.type_id AS "typeId", r.is_clean AS "isClean",
       CASE
         WHEN EXISTS (
           SELECT 1 FROM room_periods p JOIN bookings b ON b.id = p.booking_id
           WHERE p.room_id = r.id AND p.holds_room AND b.status = 'checked_in'
             AND lower(p.period) <= $2::date
             -- Гость уже перешёл в другой номер.
             AND NOT EXISTS (
               SELECT 1 FROM room_periods n WHERE n.booking_id = p.booking_id
                 AND n.period > p.period AND lower(n.period) <= $2::date)
         ) THEN 'live'
         WHEN EXISTS (
           SELECT 1 FROM room_periods p
           WHERE p.room_id = r.id AND p.holds_room AND p.kind = 'repair'
             AND p.period @> $2::date
         ) THEN 'repair'
         WHEN NOT r.is_clean THEN 'dirty'
         ELSE 'free'
       END AS state,
       (SELECT coalesce(json_agg(json_build_object('id', p.id,
          'from', lower(p.period), 'to', upper(p.period), 'reason', p.reason)
          ORDER BY p.period), '[]')
        FROM room_periods p
        WHERE p.room_id = r.id AND p.holds_room AND p.kind = 'repair'
          AND upper(p.period) > $2::date) AS repairs
     FROM rooms r WHERE r.hotel_id = $1 AND r.is_active
     ORDER BY length(r.name), r.name`,
    [hotelId, getToday()],
  );
  return rows;
}

export async function listTypes(hotelId: string): Promise<RoomType[]> {
  const { rows } = await getPool().query<RoomType>(
    `SELECT id, name, capacity, price, description FROM room_types
     WHERE hotel_id = $1 ORDER BY price, name`,
    [hotelId],
  );
  return rows;
}

export type LockedRoom = {
  typeId: string;
  capacity: number;
  price: string;
};

/** Номера, обозначение которых начинается с набранного. */
export async function searchRooms(hotelId: string, text: string) {
  const { rows } = await getPool().query<{ id: string; name: string; typeName: string }>(
    `SELECT r.id, r.name, t.name AS "typeName"
     FROM rooms r JOIN room_types t ON t.id = r.type_id
     WHERE r.hotel_id = $1 AND r.is_active AND starts_with(lower(r.name), lower($2))
     ORDER BY length(r.name), r.name LIMIT 4`,
    [hotelId, text],
  );
  return rows;
}

/** Блокирует номер, чтобы брони и ремонты в нём шли по очереди. */
export async function lockRoom(
  client: PoolClient,
  hotelId: string,
  roomId: string,
): Promise<LockedRoom | null> {
  const { rows } = await client.query<LockedRoom>(
    `SELECT r.type_id AS "typeId", t.capacity, t.price
     FROM rooms r JOIN room_types t ON t.id = r.type_id
     WHERE r.hotel_id = $1 AND r.id = $2 AND r.is_active
     FOR UPDATE OF r`,
    [hotelId, roomId],
  );
  return rows[0] ?? null;
}

export async function setClean(
  actor: Actor,
  roomId: string,
  isClean: boolean,
): Promise<void> {
  await withTransaction(async (client) => {
    const { rowCount } = await client.query(
      `UPDATE rooms SET is_clean = $3
       WHERE hotel_id = $1 AND id = $2 AND is_clean <> $3`,
      [actor.hotelId, roomId, isClean],
    );
    if (rowCount) {
      await writeAudit(client, actor, isClean ? "room.clean" : "room.dirty", {
        entityId: roomId,
      });
    }
  });
}

/** false — такое название в гостинице уже есть. */
export async function createType(
  actor: Actor,
  type: {
    name: string;
    capacity: number;
    price: string;
    description: string | null;
  },
): Promise<boolean> {
  return withTransaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO room_types (hotel_id, name, capacity, price, description)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id`,
      [actor.hotelId, type.name, type.capacity, type.price, type.description],
    );
    if (!rows[0]) return false;
    await writeAudit(client, actor, "type.create", { entityId: rows[0].id });
    return true;
  });
}

/** Старые брони не меняются: цена скопирована в них при создании. */
export async function setTypePrice(
  actor: Actor,
  typeId: string,
  price: string,
): Promise<void> {
  await withTransaction(async (client) => {
    const { rows } = await client.query<{ price: string }>(
      `SELECT price FROM room_types WHERE hotel_id = $1 AND id = $2 FOR UPDATE`,
      [actor.hotelId, typeId],
    );
    if (!rows[0]) return;
    await client.query("UPDATE room_types SET price = $2 WHERE id = $1", [
      typeId,
      price,
    ]);
    await writeAudit(client, actor, "type.price", {
      entityId: typeId,
      changes: { price: [rows[0].price, price] },
    });
  });
}

export async function createRoom(
  actor: Actor,
  room: { name: string; typeId: string; floor: number | null },
): Promise<boolean> {
  return withTransaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO rooms (hotel_id, type_id, name, floor)
       VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id`,
      [actor.hotelId, room.typeId, room.name, room.floor],
    );
    if (!rows[0]) return false;
    await writeAudit(client, actor, "room.create", { entityId: rows[0].id });
    return true;
  });
}

/** Номер с историей не удаляется. false — в нём живут или есть будущие брони. */
export async function retireRoom(
  actor: Actor,
  roomId: string,
): Promise<boolean> {
  return withTransaction(async (client) => {
    if (!(await lockRoom(client, actor.hotelId, roomId))) return true;
    const { rowCount } = await client.query(
      `UPDATE rooms r SET is_active = false
       WHERE r.id = $1 AND NOT EXISTS (
         SELECT 1 FROM room_periods p LEFT JOIN bookings b ON b.id = p.booking_id
         WHERE p.room_id = r.id AND p.holds_room
           AND (upper(p.period) > $2::date OR b.status = 'checked_in'))`,
      [roomId, getToday()],
    );
    if (!rowCount) return false;
    await writeAudit(client, actor, "room.retire", { entityId: roomId });
    return true;
  });
}
