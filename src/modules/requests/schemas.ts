import { z } from "zod";
import { reasonSchema } from "@/lib/money-schema";
import { bookingExtraSchema, searchSchema } from "@/modules/bookings/schemas";
import { guestSchema } from "@/modules/guests/schemas";

/** Даты и число гостей проверяет `searchSchema`, остальное — эта схема. */
const detailsSchema = guestSchema
  .extend(bookingExtraSchema.shape)
  .extend({ typeId: z.uuid(), price: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/) });

export const requestSchema = searchSchema.and(detailsSchema);
export type RequestInput = z.output<typeof requestSchema>;

export const declineSchema = z.object({ id: z.uuid(), reason: reasonSchema });
