import { z } from "zod";
import { countNights, isDate } from "@/lib/dates";
import { moneySchema, reasonSchema } from "@/lib/money-schema";
import { statusNames, type BookingStatus } from "./statuses";

export const MAX_NIGHTS = 90;

export const dateSchema = z
  .string("Выберите дату")
  .refine(isDate, "Выберите дату");
export const uuidSchema = z.uuid();

const period = { from: dateSchema, to: dateSchema };

const checkPeriod = (
  { from, to }: { from: string; to: string },
  context: z.RefinementCtx,
) => {
  const nights = countNights(from, to);
  if (nights < 1) {
    context.addIssue({
      code: "custom",
      message: "Дата окончания должна быть позже даты начала",
    });
  } else if (nights > MAX_NIGHTS) {
    context.addIssue({
      code: "custom",
      message: `Не больше ${MAX_NIGHTS} ночей`,
    });
  }
};

const people = z.coerce
  .number("Укажите число гостей")
  .int("Укажите число гостей")
  .min(1, "Нужен хотя бы один гость")
  .max(20, "Не больше 20 гостей");

export const searchSchema = z.object({ ...period, people }).superRefine(checkPeriod);

export const staySchema = z
  .object({ ...period, people, roomId: z.uuid("Выберите номер") })
  .superRefine(checkPeriod);

export const bookingExtraSchema = z.object({
  key: z.uuid(),
  comment: z
    .string()
    .trim()
    .max(500, "Комментарий длиннее 500 знаков")
    .transform((value) => value || null),
});

export const closeSchema = z.object({
  id: z.uuid(),
  move: z.enum(["cancel", "noShow"]),
  reason: reasonSchema,
  retention: moneySchema,
});

export const nightPriceSchema = z.object({
  id: z.uuid(),
  price: moneySchema,
  reason: reasonSchema,
});

export const extendSchema = z.object({
  id: z.uuid(),
  to: dateSchema,
  roomId: z.uuid("Выберите номер"),
});

export const checkOutSchema = z.object({
  id: z.uuid(),
  overstay: z.enum(["nights", "onTime", "fee"]).optional(),
  fee: z
    .union([z.literal("").transform(() => undefined), moneySchema])
    .optional(),
  reason: z.string().trim().max(200, "Причина длиннее 200 знаков").optional(),
});

export const repairSchema = z
  .object({ ...period, roomId: z.uuid(), reason: reasonSchema })
  .superRefine(checkPeriod);

const statuses = Object.keys(statusNames) as [BookingStatus, ...BookingStatus[]];

/** Неверные значения из адреса страницы просто не применяются. */
export const listSchema = z.object({
  status: z.enum(statuses).nullable().catch(null),
  date: dateSchema.nullable().catch(null),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
