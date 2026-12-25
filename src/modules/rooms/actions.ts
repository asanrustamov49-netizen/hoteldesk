"use server";

import { refresh } from "next/cache";
import { firstError, type FormResult } from "@/lib/form";
import { toActor } from "@/modules/auth/actor";
import { requireAdmin, requireUser } from "@/modules/auth/server/current-user";
import {
  roomIdSchema,
  roomSchema,
  typePriceSchema,
  typeSchema,
} from "./schemas";
import {
  createRoom,
  createType,
  retireRoom,
  setClean,
  setTypePrice,
} from "./server/rooms";

export async function markClean(form: FormData): Promise<void> {
  const actor = toActor(await requireUser());
  const roomId = roomIdSchema.parse(form.get("roomId"));
  await setClean(actor, roomId, form.get("clean") === "yes");
  refresh();
}

export async function addType(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = typeSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  if (!(await createType(actor, input.data))) {
    return { error: "Такая категория уже есть." };
  }
  refresh();
  return { done: "Категория добавлена" };
}

export async function changePrice(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = typePriceSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  await setTypePrice(actor, input.data.typeId, input.data.price);
  refresh();
  return { done: "Цена сохранена. Старые брони не изменились." };
}

export async function addRoom(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = roomSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  if (!(await createRoom(actor, input.data))) {
    return { error: "Номер с таким обозначением уже есть или был раньше." };
  }
  refresh();
  return { done: "Номер добавлен" };
}

export async function removeRoom(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const removed = await retireRoom(actor, roomIdSchema.parse(form.get("roomId")));
  if (!removed) {
    return { error: "В номере живут, идёт ремонт или есть будущие брони." };
  }
  refresh();
  return {};
}
