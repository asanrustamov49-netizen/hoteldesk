import { z } from "zod";
import { phoneSchema } from "@/modules/auth/schemas";

export const guestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Введите имя гостя")
    .max(100, "Имя слишком длинное"),
  phone: phoneSchema,
});

export const guestCardSchema = guestSchema.extend({
  note: z
    .string()
    .trim()
    .max(500, "Заметка длиннее 500 знаков")
    .transform((value) => value || null),
});

export const searchTextSchema = z.string().trim().min(2).max(100);
