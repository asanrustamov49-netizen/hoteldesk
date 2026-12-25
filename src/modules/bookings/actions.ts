"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { SearchItem } from "@/components/shared/live-search";
import { firstError, type FormResult } from "@/lib/form";
import { formatDay } from "@/lib/format/stay";
import { toActor } from "@/modules/auth/actor";
import { requireAdmin, requireUser } from "@/modules/auth/server/current-user";
import { guestSchema, searchTextSchema } from "@/modules/guests/schemas";
import {
  bookingExtraSchema,
  checkOutSchema,
  closeSchema,
  extendSchema,
  nightPriceSchema,
  repairSchema,
  staySchema,
  uuidSchema,
} from "./schemas";
import { searchBookings } from "./server/bookings";
import { changeBooking, closeBooking, createBooking } from "./server/change";
import { endRepair, startRepair } from "./server/periods";
import { readBookingStart, type BookingParams, type BookingStart } from "./server/start";
import { checkIn, checkOut, extendStay, moveGuest, setNightPrice } from "./server/stay";
import { bookingErrors, statusNames, type BookingError } from "./statuses";

function openBooking(result: { id: string } | { error: BookingError }): FormResult {
  if ("error" in result) return { error: bookingErrors[result.error] };
  refresh();
  redirect(`/bookings/${result.id}`);
}

/** Форма в окне: свободные номера без перехода на другую страницу. */
export async function startBooking(params: BookingParams): Promise<BookingStart> {
  const { hotel } = await requireUser();
  return readBookingStart(hotel.id, params);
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
    await createBooking(actor, {
      ...stay.data,
      ...extra.data,
      guest,
      checkIn: fields.checkIn === "yes",
    }),
  );
}

export async function editBooking(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const id = uuidSchema.parse(form.get("id"));
  const stay = staySchema.safeParse(Object.fromEntries(form));
  if (!stay.success) return firstError(stay.error);
  return openBooking(await changeBooking(actor, id, stay.data));
}

export async function finishBooking(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = closeSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  const { id, move, ...details } = input.data;
  return stayHere(await closeBooking(actor, id, move, details));
}

/** Из списка «Сегодня» и со страницы брони: остаёмся там же. */
function stayHere(result: { id: string } | { error: BookingError }): FormResult {
  if ("error" in result) return { error: bookingErrors[result.error] };
  refresh();
  return {};
}

export async function checkInGuest(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const id = uuidSchema.parse(form.get("id"));
  return stayHere(await checkIn(actor, id, form.get("confirmDirty") === "yes"));
}

export async function checkOutGuest(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = checkOutSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  if (input.data.overstay === "fee" && !input.data.fee) {
    return { error: "Введите сумму доплаты" };
  }
  return stayHere(await checkOut(actor, input.data.id, input.data));
}

export async function prolongStay(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const input = extendSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return openBooking(await extendStay(actor, input.data.id, input.data));
}

export async function changeRoom(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireUser());
  const id = uuidSchema.parse(form.get("id"));
  const roomId = uuidSchema.safeParse(form.get("roomId"));
  if (!roomId.success) return { error: "Выберите номер" };
  return openBooking(await moveGuest(actor, id, roomId.data));
}

export async function changeNightPrice(form: FormData): Promise<FormResult> {
  const actor = toActor(await requireAdmin());
  const input = nightPriceSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return firstError(input.error);
  return stayHere(await setNightPrice(actor, input.data.id, input.data));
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
  refresh();
  return { done: "Номер закрыт на ремонт" };
}

export async function openRoom(form: FormData): Promise<void> {
  const actor = toActor(await requireAdmin());
  await endRepair(actor, uuidSchema.parse(form.get("periodId")));
  refresh();
}
