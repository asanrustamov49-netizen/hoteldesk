import { z } from "zod";
import { moneySchema, reasonSchema } from "@/lib/money-schema";

const line = { bookingId: z.uuid(), key: z.uuid() };

export const lineSchema = z.object({
  ...line,
  serviceId: z.uuid("Выберите услугу"),
  quantity: z.coerce
    .number("Укажите количество")
    .int("Укажите количество")
    .min(1, "Количество от 1 до 99")
    .max(99, "Количество от 1 до 99"),
});

export const paymentSchema = z.object({
  ...line,
  kind: z.enum(["payment", "refund"]),
  method: z.enum(["cash", "card", "transfer"]),
  amount: moneySchema.refine((value) => Number(value) > 0, "Сумма больше нуля"),
});

export const voidSchema = z.object({
  bookingId: z.uuid(),
  lineId: z.uuid(),
  what: z.enum(["service", "payment"]),
  reason: reasonSchema,
});

export const serviceSchema = z.object({
  name: z.string().trim().min(1, "Введите название").max(60, "Название до 60 знаков"),
  price: moneySchema,
});

export const serviceChangeSchema = z.object({
  id: z.uuid(),
  price: moneySchema,
  isActive: z.literal("yes").optional(),
});
