"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { SearchItem } from "@/components/shared/live-search";
import { firstError, type FormResult } from "@/lib/form";
import { toActor } from "@/modules/auth/actor";
import { requireUser } from "@/modules/auth/server/current-user";
import { guestCardSchema, searchTextSchema } from "./schemas";
import { searchGuests, updateGuest, type Guest } from "./server/guests";

export async function findGuests(text: string): Promise<Guest[]> {
  const { hotel } = await requireUser();
  return searchGuests(hotel.id, searchTextSchema.parse(text));
}

export async function findGuestLinks(text: string): Promise<SearchItem[]> {
  return (await findGuests(text)).map((guest) => ({
    href: `/guests/${guest.id}`,
    title: guest.name,
    note: guest.phone,
  }));
}

export async function saveGuest(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = guestCardSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  await updateGuest(actor, z.uuid().parse(form.get("id")), input.data);
  revalidatePath("/", "layout");
  return { done: "Сохранено" };
}
