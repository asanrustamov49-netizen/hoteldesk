import "server-only";
import { addDays, getToday } from "@/lib/dates";
import { getGuest } from "@/modules/guests/server/guests";
import { listTypes } from "@/modules/rooms/server/rooms";
import { uuidSchema } from "../schemas";
import { readSearch } from "../search";
import { findFreeRooms } from "./periods";

export type BookingParams = Record<string, string | string[] | undefined>;

/** Всё для формы новой брони: свободные номера, категории и выбранный гость. */
export async function readBookingStart(hotelId: string, params: BookingParams) {
  const today = getToday();
  const { stay, error } = readSearch(params, {
    from: today,
    to: addDays(today, 1),
    people: 1,
  });
  const guestId = uuidSchema.safeParse(params.guest).data;
  const [free, types, guest] = await Promise.all([
    findFreeRooms(hotelId, stay),
    listTypes(hotelId),
    guestId ? getGuest(hotelId, guestId) : null,
  ]);
  const type = types.find(({ id }) => id === params.type);

  return {
    today,
    stay,
    error,
    rooms: type ? free.filter(({ typeName }) => typeName === type.name) : free,
    types: types.map(({ id, name }) => ({ id, name })),
    typeId: type?.id ?? "",
    roomId: uuidSchema.safeParse(params.room).data,
    guest: guest && { id: guest.id, name: guest.name, phone: guest.phone },
  };
}

export type BookingStart = Awaited<ReturnType<typeof readBookingStart>>;
