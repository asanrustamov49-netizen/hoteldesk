import "server-only";
import { cache } from "react";
import { getToday } from "@/lib/dates";
import { getPool } from "@/lib/db";

export type NoticeKind =
  | "request"
  | "lateDeparture"
  | "lateArrival"
  | "debt"
  | "arrival"
  | "departure";

export type Notice = {
  kind: NoticeKind;
  id: string;
  name: string;
  /** Категория заявки или номер комнаты. */
  subject: string;
  from: string;
  to: string;
  /** Долг, только у выехавших. */
  balance: string | null;
};

/**
 * Дела, которые ждут сотрудника. Отдельно не хранятся: дело сделано —
 * уведомление исчезло само. Один запрос на шапку, меню и «Сегодня».
 */
export const listNotices = cache(async (hotelId: string): Promise<Notice[]> => {
  const { rows } = await getPool().query<Notice>(
    `SELECT 'request' AS kind, q.id, q.name, t.name AS subject,
       q.arrival AS "from", q.departure AS "to", NULL::numeric AS balance
     FROM booking_requests q JOIN room_types t ON t.id = q.type_id
     WHERE q.hotel_id = $1 AND q.status = 'new'
     UNION ALL
     SELECT CASE
         WHEN b.status = 'booked' AND s.starts < $2::date THEN 'lateArrival'
         WHEN b.status = 'booked' THEN 'arrival'
         WHEN b.status = 'checked_out' THEN 'debt'
         WHEN s.ends < $2::date THEN 'lateDeparture'
         ELSE 'departure' END,
       b.id, g.name, s.room, s.starts, s.ends,
       CASE WHEN b.status = 'checked_out' THEN f.balance END
     FROM bookings b
     JOIN guests g ON g.id = b.guest_id
     JOIN booking_bills f ON f.booking_id = b.id
     JOIN LATERAL (
       SELECT min(lower(p.period)) AS starts, max(upper(p.period)) AS ends,
         (array_agg(r.name ORDER BY p.period DESC))[1] AS room
       FROM room_periods p JOIN rooms r ON r.id = p.room_id
       WHERE p.booking_id = b.id
     ) s ON true
     WHERE b.hotel_id = $1 AND (
       (b.status = 'booked' AND s.starts <= $2::date)
       OR (b.status = 'checked_in' AND s.ends <= $2::date)
       OR (b.status = 'checked_out' AND f.balance > 0))
     ORDER BY 5, 3`,
    [hotelId, getToday()],
  );
  return rows;
});

const isUrgent = ({ kind }: Notice) => kind !== "arrival" && kind !== "departure";

/** Заезды и выезды по плану в счётчик не входят: это обычный день. */
export const pickUrgent = (notices: Notice[]) => notices.filter(isUrgent);

export const countRequests = (notices: Notice[]) =>
  notices.filter(({ kind }) => kind === "request").length;

/** Меняется, когда появилось или исчезло любое срочное дело. */
export const getNoticeKey = (notices: Notice[]) =>
  pickUrgent(notices)
    .map(({ kind, id }) => kind + id)
    .sort()
    .join();
