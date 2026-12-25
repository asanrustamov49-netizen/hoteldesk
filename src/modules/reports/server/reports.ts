import "server-only";
import { getPool } from "@/lib/db";

export type PeriodReport = {
  available: number;
  sold: number;
  stay: string;
  services: string;
};

/** Обе даты входят в период. Удержания при отменах сюда не попадают. */
export async function getPeriodReport(
  hotelId: string,
  from: string,
  to: string,
): Promise<PeriodReport> {
  const { rows } = await getPool().query<PeriodReport>(
    `WITH span AS (SELECT daterange($2::date, $3::date, '[]') AS days),
     nights AS (
       SELECT p.kind, p.price, r.is_active AS active,
         upper(p.period * span.days) - lower(p.period * span.days) AS n
       FROM span, room_periods p
       JOIN rooms r ON r.id = p.room_id
       LEFT JOIN bookings b ON b.id = p.booking_id
       WHERE p.hotel_id = $1 AND p.period && span.days
         AND ((p.kind = 'repair' AND p.holds_room)
           OR b.status IN ('booked', 'checked_in', 'checked_out'))
     )
     SELECT
       ((SELECT count(*) FROM rooms WHERE hotel_id = $1 AND is_active)
         * ($3::date - $2::date + 1)
         - coalesce(sum(n) FILTER (WHERE kind = 'repair' AND active), 0))::int AS available,
       coalesce(sum(n) FILTER (WHERE kind = 'stay'), 0)::int AS sold,
       coalesce(sum(n * price) FILTER (WHERE kind = 'stay'), 0) AS stay,
       (SELECT coalesce(sum(price * quantity), 0) FROM booking_services
        WHERE hotel_id = $1 AND voided_at IS NULL
          AND (created_at AT TIME ZONE 'Asia/Bishkek')::date BETWEEN $2 AND $3) AS services
     FROM nights`,
    [hotelId, from, to],
  );
  return rows[0];
}

export type DayTakings = {
  day: string;
  cash: string;
  card: string;
  transfer: string;
  total: string;
};

/** Поступления за вычетом возвратов: сверка кассы в конце смены. */
export async function listTakings(
  hotelId: string,
  from: string,
  to: string,
): Promise<DayTakings[]> {
  const { rows } = await getPool().query<DayTakings>(
    `SELECT day,
       coalesce(sum(sum) FILTER (WHERE method = 'cash'), 0) AS cash,
       coalesce(sum(sum) FILTER (WHERE method = 'card'), 0) AS card,
       coalesce(sum(sum) FILTER (WHERE method = 'transfer'), 0) AS transfer,
       sum(sum) AS total
     FROM (
       SELECT (created_at AT TIME ZONE 'Asia/Bishkek')::date AS day, method,
         CASE kind WHEN 'payment' THEN amount ELSE -amount END AS sum
       FROM payments WHERE hotel_id = $1 AND voided_at IS NULL
     ) p
     WHERE day BETWEEN $2 AND $3 GROUP BY day ORDER BY day DESC`,
    [hotelId, from, to],
  );
  return rows;
}
