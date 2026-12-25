"use server";

import { z } from "zod";
import type { IconName } from "@/components/ui/icon";
import type { SearchItem } from "@/components/shared/live-search";
import { requireUser } from "@/modules/auth/server/current-user";
import { toBookingItem } from "@/modules/bookings/search-item";
import { searchBookings } from "@/modules/bookings/server/bookings";
import { toGuestItem } from "@/modules/guests/search-item";
import { searchGuests } from "@/modules/guests/server/guests";
import { searchRooms } from "@/modules/rooms/server/rooms";

export type SearchGroup = { name: string; icon: IconName; items: SearchItem[] };

const textSchema = z.string().trim().min(1).max(100);

/** Брони, гости и номера открытой гостиницы одним запросом. */
export async function findAnything(value: string): Promise<SearchGroup[]> {
  const { hotel } = await requireUser();
  // «Номер 12» и «бронь 105» ищут по самому числу.
  const text = textSchema
    .parse(value)
    .replace(/^(номер|комната|бронь|гость)\s+(?=\S)/i, "");
  const [rooms, bookings, guests] = await Promise.all([
    searchRooms(hotel.id, text),
    searchBookings(hotel.id, text),
    searchGuests(hotel.id, text),
  ]);
  const groups: SearchGroup[] = [
    {
      name: "Номера",
      icon: "rooms",
      items: rooms.map((room) => ({
        href: `/rooms#room-${room.id}`,
        title: `Номер ${room.name}`,
        note: room.typeName,
      })),
    },
    { name: "Брони", icon: "bookings", items: bookings.map(toBookingItem) },
    { name: "Гости", icon: "guests", items: guests.map(toGuestItem) },
  ];
  return groups.filter(({ items }) => items.length > 0);
}
