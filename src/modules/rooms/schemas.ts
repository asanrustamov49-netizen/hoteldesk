import { z } from "zod";
import { moneySchema } from "@/lib/money-schema";

export const typeSchema = z.object({
  name: z.string().trim().min(1, "Введите название").max(60, "Слишком длинно"),
  capacity: z.coerce
    .number("Укажите вместимость")
    .int("Укажите вместимость целым числом")
    .min(1, "Вместимость от 1 до 20")
    .max(20, "Вместимость от 1 до 20"),
  price: moneySchema,
  description: z
    .string()
    .trim()
    .max(300, "Описание длиннее 300 знаков")
    .transform((value) => value || null),
});

export const typePriceSchema = z.object({ typeId: z.uuid(), price: moneySchema });

export const roomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Введите обозначение номера")
    .max(20, "Обозначение до 20 знаков"),
  typeId: z.uuid("Выберите категорию"),
  floor: z
    .string()
    .trim()
    .regex(/^(-?\d{1,2})?$/, "Этаж — целое число")
    .transform((value) => (value ? Number(value) : null)),
});

export const roomIdSchema = z.uuid();
