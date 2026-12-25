"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { firstError, type FormResult } from "@/lib/form";
import { normalizePhone } from "@/lib/format/phone";
import { toActor } from "@/modules/auth/actor";
import { requireAdmin } from "@/modules/auth/server/current-user";
import { saveHotel } from "./server/hotel";

const text = (message: string) =>
  z.string().trim().min(1, message).max(120, "Не длиннее 120 знаков");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Укажите время");

const schema = z.object({
  name: text("Введите название").max(80, "Название до 80 знаков"),
  city: text("Введите город"),
  address: text("Введите адрес"),
  phone: z
    .string()
    .trim()
    .refine((value) => !value || normalizePhone(value), "Телефон введён неверно")
    .transform((value) => normalizePhone(value)),
  checkIn: time,
  checkOut: time,
});

export async function saveSettings(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  await saveHotel(actor, input.data);
  revalidatePath("/", "layout");
  return { done: "Настройки сохранены" };
}
