import "server-only";
import { cache } from "react";
import { getPool } from "@/lib/db";

/**
 * Единственное чтение без входа. Наружу уходят только гостиницы, категории,
 * цены и число свободных номеров: ни гостей, ни броней.
 */
export type PublicHotel = {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  phone: string | null;
  checkIn: string;
  checkOut: string;
  /** Самая низкая цена ночи. */
  minPrice: string;
};

export const listHotels = cache(async (): Promise<PublicHotel[]> => {
  const { rows } = await getPool().query<PublicHotel>(
    `SELECT h.id, h.slug, h.name, h.city, h.address, h.phone,
       to_char(h.check_in_time, 'HH24:MI') AS "checkIn",
       to_char(h.check_out_time, 'HH24:MI') AS "checkOut",
       min(t.price) AS "minPrice"
     FROM hotels h
     JOIN room_types t ON t.hotel_id = h.id
     JOIN rooms r ON r.type_id = t.id AND r.is_active
     GROUP BY h.id ORDER BY h.name`,
  );
  return rows;
});

export type Offer = {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  price: string;
  total: string;
  /** Сколько номеров свободно на все ночи. */
  free: number;
  /** Место категории по цене, от самой простой. */
  level: number;
};

export async function listOffers(
  hotelId: string,
  stay: { from: string; to: string; people: number },
): Promise<Offer[]> {
  const { rows } = await getPool().query<Offer>(
    `SELECT * FROM (
       SELECT t.id, t.name, t.description, t.capacity, t.price,
         t.price * ($3::date - $2::date) AS total,
         count(*) FILTER (WHERE NOT EXISTS (
           SELECT 1 FROM room_periods p WHERE p.room_id = r.id AND p.holds_room
             AND p.period && daterange($2::date, $3::date)))::int AS free,
         (row_number() OVER (ORDER BY t.price, t.name) - 1)::int AS level
       FROM room_types t JOIN rooms r ON r.type_id = t.id AND r.is_active
       WHERE t.hotel_id = $1 GROUP BY t.id
     ) o WHERE capacity >= $4 ORDER BY free = 0, level`,
    [hotelId, stay.from, stay.to, stay.people],
  );
  return rows;
}
