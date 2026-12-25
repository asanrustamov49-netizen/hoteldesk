import { z } from "zod";

const priceSchema = z
  .string()
  .trim()
  .regex(/^\d{1,7}([.,]\d{1,2})?$/, "Введите цену числом, например 3200")
  .transform((value) => value.replace(",", "."));

export const typeSchema = z.object({
  name: z.string().trim().min(1, "Введите название").max(60, "Слишком длинно"),
  capacity: z.coerce
    .number("Укажите вместимость")
    .int("Укажите вместимость целым числом")
    .min(1, "Вместимость от 1 до 20")
    .max(20, "Вместимость от 1 до 20"),
  price: priceSchema,
});

export const typePriceSchema = z.object({ typeId: z.uuid(), price: priceSchema });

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
