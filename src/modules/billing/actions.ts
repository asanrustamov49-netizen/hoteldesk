"use server";

import { revalidatePath } from "next/cache";
import { firstError, type FormResult } from "@/lib/form";
import { toActor } from "@/modules/auth/actor";
import { requireAdmin, requireUser } from "@/modules/auth/server/current-user";
import { bookingErrors, type BookingError } from "@/modules/bookings/statuses";
import {
  lineSchema,
  paymentSchema,
  serviceChangeSchema,
  serviceSchema,
  voidSchema,
} from "./schemas";
import { changeService, createService } from "./server/catalog";
import { addPayment, addService, voidLine } from "./server/lines";

const refreshPages = () => revalidatePath("/", "layout");

function answer({ error }: { error?: BookingError }, done: string): FormResult {
  if (error) return { error: bookingErrors[error] };
  refreshPages();
  return { done };
}

export async function putService(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = lineSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return answer(await addService(actor, input.data), "Услуга добавлена");
}

export async function putPayment(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = paymentSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return answer(
    await addPayment(actor, input.data),
    input.data.kind === "payment" ? "Оплата записана" : "Возврат записан",
  );
}

export async function cancelLine(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = voidSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return answer(await voidLine(actor, input.data), "Аннулировано");
}

export async function newService(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = serviceSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  if (!(await createService(actor, input.data))) {
    return { error: "Такая услуга уже есть." };
  }
  refreshPages();
  return { done: "Услуга добавлена" };
}

export async function saveService(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = serviceChangeSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  await changeService(actor, {
    ...input.data,
    isActive: input.data.isActive === "yes",
  });
  refreshPages();
  return { done: "Сохранено. Старые счета не изменились." };
}
