import type { ReactNode } from "react";
import { formatMoment } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights } from "@/lib/format/stay";
import { sumNights, type Nights } from "@/modules/bookings/nights";
import { kindNames, methodNames } from "../names";
import type { Bill } from "../server/bill";

function Line({
  title,
  sum,
  isVoid = false,
  children,
}: {
  title: string;
  sum: string;
  isVoid?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className="py-2">
      <div className={`flex justify-between gap-4 ${isVoid ? "text-muted line-through" : ""}`}>
        <span>{title}</span>
        <span className="whitespace-nowrap tabular-nums">{sum}</span>
      </div>
      {children}
    </li>
  );
}

/** Один и тот же счёт на странице брони и в печати. */
export function BillTable({
  bill,
  nights,
  isClosed,
  extra,
}: {
  bill: Bill;
  nights: Nights[];
  /** Отмена или незаезд: вместо ночей стоит удержание. */
  isClosed: boolean;
  /** Кнопка аннулирования под строкой; в печати её нет. */
  extra?: (what: "service" | "payment", id: string) => ReactNode;
}) {
  const showVoid = Boolean(extra);
  const balance = Number(bill.balance);

  return (
    <div>
      <ul className="divide-y divide-border">
        {isClosed
          ? Number(bill.stay) > 0 && (
              <Line title="Удержание" sum={formatMoney(bill.stay)} />
            )
          : nights.map((part) => (
              <Line
                key={part.id}
                title={`Номер ${part.room}, ${formatNights(part.from, part.to)} по ${formatMoney(part.price)}`}
                sum={formatMoney(sumNights([part]))}
              >
                <span className="text-sm text-muted">
                  {formatDay(part.from)} – {formatDay(part.to)}
                </span>
              </Line>
            ))}
        {bill.services
          .filter((line) => showVoid || !line.voidReason)
          .map((line) => (
            <Line
              key={line.id}
              title={`${line.name}, ${line.quantity} × ${formatMoney(line.price)}`}
              sum={formatMoney(line.sum)}
              isVoid={Boolean(line.voidReason)}
            >
              {line.voidReason ? (
                <span className="text-sm text-muted">Аннулировано: {line.voidReason}</span>
              ) : (
                extra?.("service", line.id)
              )}
            </Line>
          ))}
      </ul>
      <p className="flex justify-between border-t-2 border-border py-2 font-semibold">
        <span>Начислено</span>
        <span className="tabular-nums">{formatMoney(bill.charged)}</span>
      </p>
      <ul className="divide-y divide-border">
        {bill.payments
          .filter((line) => showVoid || !line.voidReason)
          .map((line) => (
            <Line
              key={line.id}
              title={`${kindNames[line.kind]}, ${methodNames[line.method].toLowerCase()}, ${formatMoment(line.at)}`}
              sum={`${line.kind === "payment" ? "−" : "+"} ${formatMoney(line.amount)}`}
              isVoid={Boolean(line.voidReason)}
            >
              {line.voidReason ? (
                <span className="text-sm text-muted">Аннулировано: {line.voidReason}</span>
              ) : (
                extra?.("payment", line.id)
              )}
            </Line>
          ))}
      </ul>
      <p className="mt-2 flex items-baseline justify-between gap-4 rounded-control bg-[#fdf0d2] px-4 py-3">
        <span>
          {balance > 0 ? "Осталось оплатить" : balance < 0 ? "Вернуть гостю" : "Всё оплачено"}
        </span>
        <b className="text-xl whitespace-nowrap tabular-nums sm:text-2xl">{formatMoney(Math.abs(balance))}</b>
      </p>
    </div>
  );
}
