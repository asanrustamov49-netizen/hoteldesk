import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { buttonClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { countNights } from "@/lib/dates";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights } from "@/lib/format/stay";
import { checkInGuest, checkOutGuest } from "../actions";
import { earliestEnd, sumNights, trimNights, type Nights } from "../nights";
import type { BookingLine } from "../server/bookings";

const row = "flex flex-col items-end gap-2";

export function QuickCheckIn({ id }: { id: string }) {
  return (
    <ActionForm action={checkInGuest} submit="Заселить" look="brass" className={row}>
      <input type="hidden" name="id" value={id} />
    </ActionForm>
  );
}

/** Одним нажатием, только когда всё оплачено и срок не прошёл. */
export function QuickCheckOut({ line, today }: { line: BookingLine; today: string }) {
  const hasDebt = Number(line.balance) > 0;
  if (hasDebt || line.to < today) {
    return (
      <Link href={`/bookings/${line.id}`} className={buttonClass("outline")}>
        {hasDebt ? "Принять оплату" : "Срок прошёл"}
      </Link>
    );
  }
  return (
    <ActionForm action={checkOutGuest} submit="Выселить" look="brass" className={row}>
      <input type="hidden" name="id" value={line.id} />
    </ActionForm>
  );
}

export function CheckInForm({ id, isClean }: { id: string; isClean: boolean }) {
  return (
    <ActionForm action={checkInGuest} submit="Заселить" look="brass">
      <input type="hidden" name="id" value={id} />
      {!isClean && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="confirmDirty"
            value="yes"
            className="size-5 accent-cherry"
          />
          Номер не убран, всё равно заселить
        </label>
      )}
    </ActionForm>
  );
}

const choice = "flex min-h-11 items-center gap-3";
const radio = "size-5 accent-cherry";

/** Заранее показывает, что снимется, добавится и останется к оплате. */
export function CheckOutForm({
  id,
  nights,
  balance,
  today,
  isAdmin,
}: {
  id: string;
  nights: Nights[];
  balance: string;
  today: string;
  isAdmin: boolean;
}) {
  const last = nights.at(-1)!;
  const isLate = last.to < today;
  const end = earliestEnd(nights, today);
  const lived = trimNights(nights, end);
  const dropped = isLate ? 0 : sumNights(nights) - sumNights(lived);
  const rest = Number(balance) - dropped;

  return (
    <ActionForm action={checkOutGuest} submit="Выселить" look="brass">
      <input type="hidden" name="id" value={id} />
      {dropped > 0 && (
        <p>
          Гость уезжает раньше: {formatNights(end, last.to)} на{" "}
          {formatMoney(dropped)} снимутся со счёта.
        </p>
      )}
      {isLate && (
        <fieldset>
          <legend className="font-medium">
            Выезд был {formatDay(last.to)}. Что сделать?
          </legend>
          <label className={choice}>
            <input type="radio" name="overstay" value="nights" className={radio} />
            <span>
              Добавить {formatNights(last.to, today)},{" "}
              {formatMoney(countNights(last.to, today) * Number(last.price))}
            </span>
          </label>
          <label className={choice}>
            <input type="radio" name="overstay" value="onTime" className={radio} />
            Гость уехал вовремя, отметили поздно
          </label>
          <label className={choice}>
            <input type="radio" name="overstay" value="fee" className={radio} />
            Взять доплату за поздний выезд
          </label>
          <TextField label="Сумма доплаты, сом" name="fee" inputMode="decimal" />
        </fieldset>
      )}
      {rest > 0 && (
        <p className="font-semibold text-danger">Останется долг {formatMoney(rest)}.</p>
      )}
      {rest < 0 && (
        <p className="font-semibold">Гостю нужно вернуть {formatMoney(-rest)}.</p>
      )}
      {isAdmin && (rest > 0 || isLate) && (
        <TextField label="Почему выселяем с долгом" name="reason" maxLength={200} />
      )}
    </ActionForm>
  );
}
