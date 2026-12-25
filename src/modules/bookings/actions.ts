"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SearchItem } from "@/components/shared/live-search";
import { firstError, type FormResult } from "@/lib/form";
import { formatDay } from "@/lib/format/stay";
import { toActor } from "@/modules/auth/actor";
import { requireAdmin, requireUser } from "@/modules/auth/server/current-user";
import { guestSchema, searchTextSchema } from "@/modules/guests/schemas";
import {
  bookingExtraSchema,
  cancelSchema,
  repairSchema,
  staySchema,
  uuidSchema,
} from "./schemas";
import { searchBookings } from "./server/bookings";
import { cancelBooking, changeBooking, createBooking } from "./server/change";
import { endRepair, startRepair } from "./server/periods";
import { bookingErrors, statusNames, type BookingError } from "./statuses";

const refreshPages = () => revalidatePath("/", "layout");

function openBooking(result: { id: string } | { error: BookingError }): FormResult {
  if ("error" in result) return { error: bookingErrors[result.error] };
  refreshPages();
  redirect(`/bookings/${result.id}`);
}

export async function addBooking(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const fields = Object.fromEntries(form);
  const stay = staySchema.safeParse(fields);
  if (!stay.success) return firstError(stay.error);
  const extra = bookingExtraSchema.safeParse(fields);
  if (!extra.success) return firstError(extra.error);

  let guest;
  if (fields.guestId) {
    guest = { id: uuidSchema.parse(fields.guestId) };
  } else {
    const input = guestSchema.safeParse(fields);
    if (!input.success) return firstError(input.error);
    guest = input.data;
  }
  return openBooking(
    await createBooking(actor, { ...stay.data, ...extra.data, guest }),
  );
}

export async function editBooking(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const id = uuidSchema.parse(form.get("id"));
  const stay = staySchema.safeParse(Object.fromEntries(form));
  if (!stay.success) return firstError(stay.error);
  return openBooking(await changeBooking(actor, id, stay.data));
}

export async function dropBooking(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = cancelSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return openBooking(await cancelBooking(actor, input.data.id, input.data.reason));
}

export async function findBookings(text: string): Promise<SearchItem[]> {
  const { hotel } = await requireUser();
  const found = await searchBookings(hotel.id, searchTextSchema.parse(text));
  return found.map((line) => ({
    href: `/bookings/${line.id}`,
    title: `${line.guestName}, номер ${line.room}`,
    note: `${line.number}: ${formatDay(line.from)} – ${formatDay(line.to)}, ${statusNames[line.status].toLowerCase()}`,
  }));
}

export async function closeRoom(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = repairSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  const { error } = await startRepair(actor, input.data);
  if (error === "busy") {
    return { error: "На эти даты в номере есть бронь или другой ремонт." };
  }
  if (error === "past") return { error: "Начните ремонт с сегодняшнего дня." };
  if (error) return { error: bookingErrors[error] };
  refreshPages();
  return { done: "Номер закрыт на ремонт" };
}

export async function openRoom(form: FormData): Promise<void> {
  const actor = toActor(await requireAdmin());
  await endRepair(actor, uuidSchema.parse(form.get("periodId")));
  refreshPages();
}
