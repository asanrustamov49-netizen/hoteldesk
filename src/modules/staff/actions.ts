"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { firstError, type FormResult } from "@/lib/form";
import { toActor } from "@/modules/auth/actor";
import { phoneSchema, roleSchema } from "@/modules/auth/schemas";
import { requireAdmin } from "@/modules/auth/server/current-user";
import {
  changeStaff,
  createStaff,
  resetPassword,
  staffErrors,
  type Roles,
  type StaffError,
} from "./server/staff";

const personSchema = z.object({
  name: z.string().trim().min(1, "Введите имя").max(80, "Имя до 80 знаков"),
  phone: phoneSchema,
});

/** Поля вида role:<гостиница>. Чужие гостиницы отбросит сервер. */
const readRoles = (form: FormData): Roles =>
  Object.fromEntries(
    [...form]
      .filter(([key]) => key.startsWith("role:"))
      .map(([key, value]) => [key.slice(5), roleSchema.safeParse(value).data ?? null]),
  );

function answer(result: { password: string } | { error?: StaffError }): FormResult {
  if ("error" in result && result.error) return { error: staffErrors[result.error] };
  refresh();
  return {
    keep: "password" in result,
    done:
      "password" in result
        ? `Пароль: ${result.password}. Запишите его: второй раз он не покажется.`
        : "Сохранено",
  };
}

export async function addStaff(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = personSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return answer(await createStaff(actor, { ...input.data, roles: readRoles(form) }));
}

export async function saveStaff(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  return answer(
    await changeStaff(actor, z.uuid().parse(form.get("id")), {
      roles: readRoles(form),
      isActive: form.get("isActive") === "yes",
    }),
  );
}

export async function newPassword(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  return answer(await resetPassword(actor, z.uuid().parse(form.get("id"))));
}
