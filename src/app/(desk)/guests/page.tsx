import type { Metadata } from "next";
import Link from "next/link";
import { formatPhone } from "@/lib/format/phone";
import { LiveSearch } from "@/components/shared/live-search";
import { Pager } from "@/components/shared/pager";
import { PageHead } from "@/components/ui/page-head";
import { formatStays } from "@/lib/format/stay";
import { requireUser } from "@/modules/auth/server/current-user";
import { listSchema } from "@/modules/bookings/schemas";
import { findGuestLinks } from "@/modules/guests/actions";
import { listGuests } from "@/modules/guests/server/guests";

export const metadata: Metadata = { title: "Гости" };

export default async function GuestsPage({ searchParams }: PageProps<"/guests">) {
  const { hotel } = await requireUser();
  const { page } = listSchema.parse(await searchParams);
  const { guests, hasMore } = await listGuests(hotel.id, page);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Гости"
        hint="Все, кто бронировал. Новый гость добавляется вместе с бронью."
      />
      <LiveSearch label="Найти по имени или телефону" search={findGuestLinks} />
      {guests.length > 0 ? (
        <ul className="panel divide-y divide-border py-1">
          {guests.map((guest) => (
            <li key={guest.id}>
              <Link
                href={`/guests/${guest.id}`}
                className="flex flex-wrap items-center gap-x-4 py-3 hover:text-cherry"
              >
                <span className="min-w-48 flex-1 font-semibold">{guest.name}</span>
                <span className="tabular-nums">{formatPhone(guest.phone)}</span>
                <span className="w-32 text-right text-sm text-muted">
                  {guest.stays > 0 ? `Жил(а) ${formatStays(guest.stays)}` : "Ещё не жил(а)"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">
          Гостей пока нет. Они появятся вместе с первыми бронями.
        </p>
      )}
      <Pager page={page} hasMore={hasMore} hrefOf={(next) => `/guests?page=${next}`} />
    </div>
  );
}
