import "server-only";
import { DatabaseError, type PoolClient } from "pg";
import type { BookingError, BookingStatus } from "../statuses";

/** Прерывает транзакцию понятной причиной. */
export class Refusal extends Error {
  constructor(readonly code: BookingError) {
    super(code);
  }
}

/** Пересечение дат находит база (23P01), остальное — правила в коде. */
export async function orRefusal<Result>(
  work: () => Promise<Result>,
): Promise<Result | { error: BookingError }> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Refusal) return { error: error.code };
    if (error instanceof DatabaseError && error.code === "23P01") {
      return { error: "busy" };
    }
    throw error;
  }
}

/** Все операции с бронью начинаются с этой блокировки и идут по очереди. */
export async function lockBooking(
  client: PoolClient,
  hotelId: string,
  id: string,
): Promise<BookingStatus> {
  const { rows } = await client.query<{ status: BookingStatus }>(
    "SELECT status FROM bookings WHERE hotel_id = $1 AND id = $2 FOR UPDATE",
    [hotelId, id],
  );
  if (!rows[0]) throw new Refusal("missing");
  return rows[0].status;
}
