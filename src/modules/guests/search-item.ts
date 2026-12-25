import type { SearchItem } from "@/components/shared/live-search";
import { formatPhone } from "@/lib/format/phone";
import type { Guest } from "./server/guests";

export const toGuestItem = (guest: Guest): SearchItem => ({
  href: `/guests/${guest.id}`,
  title: guest.name,
  note: formatPhone(guest.phone),
});
