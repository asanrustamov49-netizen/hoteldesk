import "server-only";
import type { PoolClient } from "pg";
import { withTransaction } from "@/lib/db";
import { writeAudit } from "@/modules/audit/server/audit";
import type { Actor } from "@/modules/auth/actor";
import { lockBooking, orRefusal, Refusal } from "@/modules/bookings/server/refusal";
import type { BookingError } from "@/modules/bookings/statuses";
import type { PayKind, PayMethod } from "../names";

type Done = { error?: BookingError };

/** Повтор с тем же ключом ничего не добавляет. */
export async function addBillLine(
  client: PoolClient,
  actor: Actor,
  line: {
    bookingId: string;
    serviceId?: string;
    name: string;
    price: string;
    quantity: number;
    key: string;
  },
): Promise<void> {
  const { rowCount } = await client.query(
    `INSERT INTO booking_services (hotel_id, booking_id, service_id, name, price,
       quantity, created_by, idempotency_key)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (hotel_id, idempotency_key) DO NOTHING`,
    [
      actor.hotelId,
      line.bookingId,
      line.serviceId,
      line.name,
      line.price,
      line.quantity,
      actor.userId,
      line.key,
    ],
  );
  if (rowCount) {
    await writeAudit(client, actor, "bill.service", {
      entityId: line.bookingId,
      changes: { service: line.name, quantity: line.quantity, price: line.price },
    });
  }
}

/** Название и цена копируются: новый прайс старые счета не меняет. */
export async function addService(
  actor: Actor,
  input: { bookingId: string; serviceId: string; quantity: number; key: string },
): Promise<Done> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      const status = await lockBooking(client, actor.hotelId, input.bookingId);
      if (status !== "booked" && status !== "checked_in") throw new Refusal("closed");
      const { rows } = await client.query<{ name: string; price: string }>(
        `SELECT name, price FROM services
         WHERE hotel_id = $1 AND id = $2 AND is_active`,
        [actor.hotelId, input.serviceId],
      );
      if (!rows[0]) throw new Refusal("missing");
      await addBillLine(client, actor, { ...input, ...rows[0] });
      return {};
    }),
  );
}

const readPaid = async (client: PoolClient, bookingId: string) => {
  const { rows } = await client.query<{ paid: string }>(
    "SELECT paid FROM booking_bills WHERE booking_id = $1",
    [bookingId],
  );
  return Number(rows[0].paid);
};

/** HotelDesk только записывает деньги, которые приняли на стойке. */
export async function addPayment(
  actor: Actor,
  input: {
    bookingId: string;
    kind: PayKind;
    method: PayMethod;
    amount: string;
    key: string;
  },
): Promise<Done> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      await lockBooking(client, actor.hotelId, input.bookingId);
      const { rowCount } = await client.query(
        `INSERT INTO payments (hotel_id, booking_id, kind, method, amount,
           created_by, idempotency_key)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (hotel_id, idempotency_key) DO NOTHING`,
        [
          actor.hotelId,
          input.bookingId,
          input.kind,
          input.method,
          input.amount,
          actor.userId,
          input.key,
        ],
      );
      if (!rowCount) return {};
      if ((await readPaid(client, input.bookingId)) < 0) throw new Refusal("refund");
      await writeAudit(client, actor, `bill.${input.kind}`, {
        entityId: input.bookingId,
        changes: { amount: input.amount, method: input.method },
      });
      return {};
    }),
  );
}

/** Ошибочная запись остаётся видна, но в счёте больше не участвует. */
export async function voidLine(
  actor: Actor,
  input: {
    bookingId: string;
    lineId: string;
    what: "service" | "payment";
    reason: string;
  },
): Promise<Done> {
  return orRefusal(() =>
    withTransaction(async (client) => {
      if (actor.role !== "admin") throw new Refusal("forbidden");
      await lockBooking(client, actor.hotelId, input.bookingId);
      const table = input.what === "service" ? "booking_services" : "payments";
      const { rowCount } = await client.query(
        `UPDATE ${table} SET voided_by = $4, voided_at = now(), void_reason = $5
         WHERE hotel_id = $1 AND booking_id = $2 AND id = $3 AND voided_at IS NULL`,
        [actor.hotelId, input.bookingId, input.lineId, actor.userId, input.reason],
      );
      if (!rowCount) throw new Refusal("voided");
      if ((await readPaid(client, input.bookingId)) < 0) throw new Refusal("refund");
      await writeAudit(
        client,
        actor,
        input.what === "service" ? "bill.voidService" : "bill.voidPayment",
        { entityId: input.bookingId, reason: input.reason },
      );
      return {};
    }),
  );
}
