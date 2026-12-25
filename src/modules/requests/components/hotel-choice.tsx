import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { formatMoney } from "@/lib/format/money";
import type { PublicHotel } from "../server/offers";
import { HotelScene } from "./hotel-scene";

/** Обе гостиницы видны сразу; выбор меняет номера ниже, даты остаются. */
export function HotelChoice({
  hotels,
  chosen,
  stay,
}: {
  hotels: PublicHotel[];
  chosen: string;
  stay: { from: string; to: string; people: number };
}) {
  return (
    <ul aria-label="Гостиницы" className="grid grid-cols-2 gap-3 sm:gap-5">
      {hotels.map(({ slug, name, city, minPrice }) => {
        const isChosen = slug === chosen;
        return (
          <li key={slug} className="rise">
            <Link
              href={{ pathname: "/", query: { hotel: slug, ...stay } }}
              replace
              scroll={false}
              aria-current={isChosen ? "true" : undefined}
              className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-border hover:ring-2 hover:ring-cherry aria-[current]:ring-4 aria-[current]:ring-cherry"
            >
              <HotelScene slug={slug} className="h-32 w-full sm:h-64" />
              {isChosen && (
                <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-surface p-1.5 font-semibold text-cherry shadow-sm sm:pr-3.5">
                  <Icon name="check" />
                  <span className="max-sm:sr-only">Выбрана</span>
                </span>
              )}
              <span className="flex flex-1 flex-wrap items-end justify-between gap-x-4 gap-y-1 p-3 sm:p-5">
                <span>
                  <span className="block text-xl font-bold sm:text-2xl">{name}</span>
                  <span className="block text-muted">{city}</span>
                </span>
                <span className="text-sm text-muted sm:text-base">
                  от <b className="whitespace-nowrap text-foreground">{formatMoney(minPrice)}</b> за ночь
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
