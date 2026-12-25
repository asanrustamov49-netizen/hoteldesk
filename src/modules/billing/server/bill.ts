import "server-only";
import { getPool } from "@/lib/db";
import type { PayKind, PayMethod } from "../names";

type Voided = { voidReason: string | null };

export type ServiceLine = Voided & {
  id: string;
  name: string;
  price: string;
  quantity: number;
  sum: string;
  at: Date;
};
export type PaymentLine = Voided & {
  id: string;
  kind: PayKind;
  method: PayMethod;
  amount: string;
  at: Date;
};

export type Bill = {
  stay: string;
  charged: string;
  paid: string;
  balance: string;
  services: ServiceLine[];
  payments: PaymentLine[];
};

export async function getBill(hotelId: string, bookingId: string): Promise<Bill | null> {
  const db = getPool();
  const ids = [hotelId, bookingId];
  const [totals, services, payments] = await Promise.all([
    db.query<Bill>(
      `SELECT stay, charged, paid, balance FROM booking_bills
       WHERE hotel_id = $1 AND booking_id = $2`,
      ids,
    ),
    db.query<ServiceLine>(
      `SELECT id, name, price, quantity, price * quantity AS sum,
         created_at AS at, void_reason AS "voidReason"
       FROM booking_services WHERE hotel_id = $1 AND booking_id = $2
       ORDER BY created_at`,
      ids,
    ),
    db.query<PaymentLine>(
      `SELECT id, kind, method, amount, created_at AS at, void_reason AS "voidReason"
       FROM payments WHERE hotel_id = $1 AND booking_id = $2 ORDER BY created_at`,
      ids,
    ),
  ]);
  const total = totals.rows[0];
  return total ? { ...total, services: services.rows, payments: payments.rows } : null;
}
