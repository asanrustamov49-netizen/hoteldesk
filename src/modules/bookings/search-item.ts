import type { SearchItem } from "@/components/shared/live-search";
import { formatDay } from "@/lib/format/stay";
import type { BookingLine } from "./server/bookings";
import { statusNames } from "./statuses";

export const toBookingItem = (line: BookingLine): SearchItem => ({
  href: `/bookings/${line.id}`,
  title: `${line.guestName}, номер ${line.room}`,
  note: `${line.number}: ${formatDay(line.from)} – ${formatDay(line.to)}, ${statusNames[line.status].toLowerCase()}`,
});
