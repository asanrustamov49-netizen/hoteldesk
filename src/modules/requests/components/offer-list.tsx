import { Icon } from "@/components/ui/icon";
import { ModalButton } from "@/components/ui/modal-button";
import { formatMoney } from "@/lib/format/money";
import { formatNights, formatPeople } from "@/lib/format/stay";
import type { Offer, PublicHotel } from "../server/offers";
import { RequestForm } from "./request-form";
import { RoomScene } from "./room-scene";

export function OfferList({
  hotel,
  offers,
  stay,
  isDemo,
}: {
  hotel: PublicHotel;
  offers: Offer[];
  stay: { from: string; to: string; people: number };
  isDemo: boolean;
}) {
  if (!offers.length) {
    return (
      <p className="panel text-lg">
        В одном номере {formatPeople(stay.people)} не поместятся. Уменьшите число гостей и
        отправьте несколько заявок.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {offers.map((offer) => (
        <li
          key={offer.id}
          className="rise panel flex flex-col overflow-hidden p-0 sm:flex-row"
        >
          <RoomScene
            slug={hotel.slug}
            capacity={offer.capacity}
            level={offer.level}
            className={`aspect-[16/10] w-full shrink-0 sm:aspect-auto sm:min-h-48 sm:w-72 ${offer.free ? "" : "opacity-50 grayscale"}`}
          />
          <div className="flex flex-1 flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center lg:gap-8">
            <div className="flex flex-col gap-2">
              <h3 className="text-2xl font-bold">{offer.name}</h3>
              {offer.description && <p>{offer.description}</p>}
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="guests" />
                  до {offer.capacity} гостей
                </span>
                {offer.free > 0 && (
                  <span className={offer.free < 3 ? "font-semibold text-cherry" : ""}>
                    {offer.free === 1 ? "Остался 1 номер" : `Свободно номеров: ${offer.free}`}
                  </span>
                )}
              </p>
            </div>
            {offer.free ? (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 lg:flex-col lg:items-end">
                <p className="lg:text-right">
                  <span className="block text-2xl font-bold tabular-nums">
                    {formatMoney(offer.total)}
                  </span>
                  <span className="block text-sm text-muted">
                    за {formatNights(stay.from, stay.to)}
                    {offer.total !== offer.price && `, ${formatMoney(offer.price)} за ночь`}
                  </span>
                </p>
                <ModalButton
                  label="Забронировать"
                  ariaLabel={`Забронировать: ${offer.name}`}
                  title={`${offer.name}, «${hotel.name}»`}
                  look="main"
                >
                  <RequestForm hotel={hotel} offer={offer} stay={stay} isDemo={isDemo} />
                </ModalButton>
              </div>
            ) : (
              <p className="shrink-0 font-semibold">На эти даты мест нет</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
