import { Suspense } from "react";
import { FadeOut } from "@/components/layout/page-transition";
import { formatPhone } from "@/lib/format/phone";
import { buttonClass } from "@/components/ui/button";
import { getPalette } from "@/config/palettes";
import { addDays, getToday } from "@/lib/dates";
import { isDemoEnabled } from "@/lib/env/server";
import { formatNights, formatPeople } from "@/lib/format/stay";
import { StaySearch } from "@/modules/bookings/components/stay-search";
import { readSearch } from "@/modules/bookings/search";
import { listHotels, listOffers, type PublicHotel } from "../server/offers";
import { HotelChoice } from "./hotel-choice";
import { OfferList } from "./offer-list";

type Stay = { from: string; to: string; people: number };

const stepLooks = [
  "bg-sun-tint text-sun",
  "bg-coral-tint text-coral",
  "bg-leaf-tint text-leaf",
];
const block = "animate-pulse rounded-3xl bg-[#d5e0e2]";

function OffersLoading() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Ищем свободные номера…</span>
      <div className={`${block} h-48`} />
      <div className={`${block} h-48`} />
    </div>
  );
}

export function BookingLoading() {
  return (
    <div role="status" className="flex flex-col gap-8">
      <span className="sr-only">Загружаем гостиницы…</span>
      <div className={`${block} h-32`} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <div className={`${block} h-52 sm:h-88`} />
        <div className={`${block} h-52 sm:h-88`} />
      </div>
    </div>
  );
}

async function Offers({ hotel, stay }: { hotel: PublicHotel; stay: Stay }) {
  const offers = await listOffers(hotel.id, stay);
  return <OfferList hotel={hotel} offers={offers} stay={stay} isDemo={isDemoEnabled()} />;
}

/** Гостиница, даты и номера на одном экране: выбор хранится в адресе страницы. */
export async function GuestBooking({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Сначала адрес: до запроса посетителя, при сборке, базы ещё нет.
  const params = await searchParams;
  const hotels = await listHotels();
  const hotel = hotels.find(({ slug }) => slug === params.hotel) ?? hotels[0];
  if (!hotel) return <p className="panel">Гостиницы пока не добавлены.</p>;

  const today = getToday();
  const first = { from: today, to: addDays(today, 1), people: 2 };
  const search = readSearch(params, first);
  const isPast = search.stay.from < today;
  const stay = isPast ? first : search.stay;
  const steps = [
    ["Отправляете заявку", "Нужны только имя и телефон. Регистрации нет."],
    ["Ресепшен подтверждает", "Проверяет даты, закрепляет за вами номер и звонит."],
    [
      "Приезжаете и платите",
      `Заезд с ${hotel.checkIn}, выезд до ${hotel.checkOut}. ${hotel.city}, ${hotel.address}.`,
    ],
  ];

  return (
    <div data-palette={getPalette(hotel.slug)} className="flex flex-col gap-12">
      <section aria-labelledby="dates" className="rounded-panel shadow-(--float)">
        <h2 id="dates" className="sr-only">
          Даты и гости
        </h2>
        <StaySearch
          action="/"
          stay={stay}
          min={today}
          error={isPast ? "Эта дата уже прошла, показываем ближайшие." : search.error}
          end={
            <a href="#rooms" className={`${buttonClass()} max-lg:col-span-full`}>
              Показать номера
            </a>
          }
        >
          <input type="hidden" name="hotel" value={hotel.slug} />
        </StaySearch>
      </section>
      <section aria-labelledby="hotels" className="flex flex-col gap-4">
        <h2 id="hotels" className="text-3xl font-bold">
          Выберите гостиницу
        </h2>
        <HotelChoice hotels={hotels} chosen={hotel.slug} stay={stay} />
      </section>
      <section aria-labelledby="rooms" className="flex flex-col gap-4">
        <div>
          <h2 id="rooms" className="text-3xl font-bold">
            Номера гостиницы «{hotel.name}»
          </h2>
          <p className="text-muted">
            {formatPeople(stay.people)}, {formatNights(stay.from, stay.to)}. Цена за весь номер.
          </p>
        </div>
        <Suspense
          key={`${hotel.id}${stay.from}${stay.to}${stay.people}`}
          fallback={
            <FadeOut>
              <OffersLoading />
            </FadeOut>
          }
        >
          <Offers hotel={hotel} stay={stay} />
        </Suspense>
      </section>
      <section aria-labelledby="steps" className="flex flex-col gap-4">
        <h2 id="steps" className="text-3xl font-bold">
          Как забронировать
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map(([title, text], index) => (
            <li key={title} className="rise panel flex gap-4 sm:flex-col">
              <span
                aria-hidden="true"
                className={`grid size-12 shrink-0 place-items-center rounded-2xl text-xl font-extrabold ${stepLooks[index]}`}
              >
                {index + 1}
              </span>
              <span>
                <span className="block text-lg font-semibold">{title}</span>
                <span className="text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        {hotel.phone && (
          <p>
            Есть вопрос? Позвоните:{" "}
            <a href={`tel:${hotel.phone}`} className="font-semibold text-cherry underline">
              {formatPhone(hotel.phone)}
            </a>
          </p>
        )}
      </section>
    </div>
  );
}
