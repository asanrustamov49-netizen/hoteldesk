import { z } from "zod";
import { normalizePhone } from "@/lib/format/phone";

export const phoneSchema = z.string().transform((value, context) => {
  const phone = normalizePhone(value);
  if (phone) return phone;
  context.addIssue({
    code: "custom",
    message: "Введите номер, например (555)-12-34-56",
  });
  return z.NEVER;
});

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, "Введите пароль").max(200, "Слишком длинный пароль"),
});

export const roleSchema = z.enum(["admin", "reception"]);
export const hotelIdSchema = z.uuid();
