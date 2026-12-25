"use client";

import { useContext, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { formatPhone } from "@/lib/format/phone";
import { RequestKey } from "@/components/shared/request-key";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CloseWindow } from "@/components/ui/modal";
import { PhoneField } from "@/components/ui/phone-field";
import { TextField } from "@/components/ui/text-field";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights, formatPeople } from "@/lib/format/stay";
import { sendRequest } from "../actions";
import type { Offer, PublicHotel } from "../server/offers";

type Props = {
  hotel: Pick<PublicHotel, "city" | "phone" | "checkIn" | "checkOut">;
  offer: Pick<Offer, "id" | "price" | "total">;
  stay: { from: string; to: string; people: number };
  isDemo: boolean;
};

function Summary({ hotel, offer, stay }: Omit<Props, "isDemo">) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-canvas p-4">
      <div>
        <dt className="text-sm text-muted">Заезд</dt>
        <dd className="font-semibold">
          {formatDay(stay.from)}, <span className="whitespace-nowrap">с {hotel.checkIn}</span>
        </dd>
      </div>
      <div>
        <dt className="text-sm text-muted">Выезд</dt>
        <dd className="font-semibold">
          {formatDay(stay.to)}, <span className="whitespace-nowrap">до {hotel.checkOut}</span>
        </dd>
      </div>
      <div>
        <dt className="text-sm text-muted">{formatPeople(stay.people)}</dt>
        <dd className="font-semibold">{formatNights(stay.from, stay.to)}</dd>
      </div>
      <div>
        <dt className="text-sm text-muted">Оплата на месте</dt>
        <dd className="font-semibold">{formatMoney(offer.total)}</dd>
      </div>
    </dl>
  );
}

/** Заявка и ответ на неё в одном окне. */
export function RequestForm({ hotel, offer, stay, isDemo }: Props) {
  const [sent, setSent] = useState<{ number: string; phone: string } | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const close = useContext(CloseWindow);
  const thanks = useRef<HTMLHeadingElement>(null);

  // Читалка экрана сразу прочтёт ответ, а окно прокрутится к нему.
  useEffect(() => {
    if (sent) thanks.current!.focus();
  }, [sent]);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await sendRequest(form).catch(() => ({
        error: "Не удалось отправить. Проверьте интернет и попробуйте ещё раз.",
      }));
      startTransition(() => {
        if ("error" in result) setError(result.error);
        else setSent(result);
      });
    });
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-[#d9f0e0] text-[#0d4a26]">
            <Icon name="check" className="size-9" />
          </span>
          <h3 ref={thanks} tabIndex={-1} className="text-2xl font-bold outline-none">
            Заявка {sent.number} отправлена
          </h3>
          <p>
            Ресепшен проверит даты и позвонит на{" "}
            <b className="whitespace-nowrap">{formatPhone(sent.phone)}</b>. Номер закрепится за вами после
            подтверждения.
          </p>
          {isDemo && (
            <p className="text-sm text-muted">
              Это демо: звонка не будет. Войдите как администратор внизу страницы и
              подтвердите заявку сами.
            </p>
          )}
        </div>
        <Summary hotel={hotel} offer={offer} stay={stay} />
        <Button type="button" onClick={() => close?.()}>
          Готово
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-4">
      <RequestKey />
      <input type="hidden" name="typeId" value={offer.id} />
      <input type="hidden" name="price" value={offer.price} />
      <input type="hidden" name="from" value={stay.from} />
      <input type="hidden" name="to" value={stay.to} />
      <input type="hidden" name="people" value={stay.people} />
      <Summary hotel={hotel} offer={offer} stay={stay} />
      <TextField label="Ваше имя" name="name" autoComplete="name" maxLength={100} required />
      <PhoneField
        label="Телефон"
        name="phone"
        autoComplete="tel"
        required
      />
      <TextField
        label="Пожелания, необязательно"
        name="comment"
        autoComplete="off"
        maxLength={500}
      />
      {isDemo && (
        <p className="text-sm text-muted">
          Гостиницы вымышлены. Не вводите данные настоящих людей.
        </p>
      )}
      <p role="alert" className="font-medium text-danger empty:hidden">
        {error}
      </p>
      <Button type="submit" disabled={pending}>
        {pending ? "Отправляем…" : "Отправить заявку"}
      </Button>
    </form>
  );
}
