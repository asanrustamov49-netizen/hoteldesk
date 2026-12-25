"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { firstError, type FormResult } from "@/lib/form";
import { readIp } from "@/lib/ip";
import { toActor } from "@/modules/auth/actor";
import { requireUser } from "@/modules/auth/server/current-user";
import { uuidSchema } from "@/modules/bookings/schemas";
import { bookingErrors } from "@/modules/bookings/statuses";
import { declineSchema, requestSchema } from "./schemas";
import { acceptRequest, createRequest, declineRequest, type SendError } from "./server/requests";

const sendErrors: Record<SendError, string> = {
  past: "Заезд не может быть раньше сегодняшнего дня.",
  gone: "На эти даты номеров этой категории уже нет. Закройте окно и выберите другой.",
  price: "Цена изменилась. Закройте окно и обновите страницу, чтобы увидеть новую.",
  limited: "Слишком много заявок. Дождитесь ответа по прежним или попробуйте завтра.",
};

/** Единственное действие без входа: заявку отправляет гость. */
export async function sendRequest(
  form: FormData,
): Promise<{ error: string } | { number: string; phone: string }> {
  const input = requestSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: firstError(input.error).error! };
  const result = await createRequest(input.data, await readIp());
  return "error" in result
    ? { error: sendErrors[result.error] }
    : { number: result.number, phone: input.data.phone };
}

export async function confirmRequest(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const result = await acceptRequest(actor, uuidSchema.parse(form.get("id")));
  if ("error" in result) return { error: bookingErrors[result.error] };
  refresh();
  redirect(`/bookings/${result.id}`);
}

export async function refuseRequest(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = declineSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  const { error } = await declineRequest(actor, input.data);
  if (error) return { error: bookingErrors[error] };
  refresh();
  return { done: "Заявка отклонена" };
}
