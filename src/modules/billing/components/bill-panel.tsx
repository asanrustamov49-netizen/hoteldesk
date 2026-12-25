import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { RequestKey } from "@/components/shared/request-key";

import { TextField } from "@/components/ui/text-field";
import { formatMoney } from "@/lib/format/money";
import type { Nights } from "@/modules/bookings/nights";
import type { BookingStatus } from "@/modules/bookings/statuses";
import { cancelLine, putPayment, putService } from "../actions";
import { methodNames, type PayKind } from "../names";
import type { Bill } from "../server/bill";
import type { Service } from "../server/catalog";
import { BillTable } from "./bill-table";

function PaymentForm({
  bookingId,
  kind,
  amount,
}: {
  bookingId: string;
  kind: PayKind;
  amount: number;
}) {
  const isPayment = kind === "payment";
  return (
    <ActionForm
      action={putPayment}
      submit={isPayment ? "Принять оплату" : "Вернуть деньги"}
      look={isPayment ? "main" : "outline"}
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="kind" value={kind} />
      <RequestKey />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          // Остаток изменился — подставляется новая сумма.
          key={amount}
          label="Сумма, сом"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={amount > 0 ? amount : ""}
        />
        <label className="flex flex-col gap-1.5 font-medium">
          Способ
          <select name="method" className="field w-full font-normal">
            {Object.entries(methodNames).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
    </ActionForm>
  );
}

const summary = "min-h-11 cursor-pointer content-center";

export function BillPanel({
  bookingId,
  status,
  bill,
  nights,
  services,
  isAdmin,
}: {
  bookingId: string;
  status: BookingStatus;
  bill: Bill;
  nights: Nights[];
  services: Service[];
  isAdmin: boolean;
}) {
  const balance = Number(bill.balance);
  const canAdd = status === "booked" || status === "checked_in";
  const offered = services.filter((service) => service.isActive);

  return (
    <section className="panel flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Счёт</h2>
        <Link
          href={`/bookings/${bookingId}/invoice`}
          className="inline-flex min-h-11 items-center underline"
        >
          Печать
        </Link>
      </div>
      <BillTable
        bill={bill}
        nights={nights}
        isClosed={status === "cancelled" || status === "no_show"}
        extra={(what, lineId) =>
          isAdmin && (
            <details className="text-sm">
              <summary className="min-h-8 cursor-pointer content-center text-muted">
                Ошибка в строке
              </summary>
              <div className="py-2">
                <ActionForm action={cancelLine} submit="Аннулировать" look="outline">
                  <input type="hidden" name="bookingId" value={bookingId} />
                  <input type="hidden" name="lineId" value={lineId} />
                  <input type="hidden" name="what" value={what} />
                  <TextField label="Причина" name="reason" maxLength={200} />
                </ActionForm>
              </div>
            </details>
          )
        }
      />
      {(balance > 0 || canAdd) && (
        <PaymentForm bookingId={bookingId} kind="payment" amount={balance} />
      )}
      {Number(bill.paid) > 0 && (
        <details open={balance < 0}>
          <summary className={summary}>Вернуть деньги гостю</summary>
          <div className="pt-2">
            <PaymentForm bookingId={bookingId} kind="refund" amount={-balance} />
          </div>
        </details>
      )}
      {canAdd && offered.length > 0 && (
        <details>
          <summary className={summary}>Добавить услугу</summary>
          <div className="pt-2">
            <ActionForm action={putService} submit="Добавить в счёт" look="outline">
              <input type="hidden" name="bookingId" value={bookingId} />
              <RequestKey />
              <div className="grid grid-cols-[1fr_6rem] gap-4">
                <label className="flex min-w-0 flex-col gap-1.5 font-medium">
                  Услуга
                  <select name="serviceId" className="field w-full font-normal">
                    {offered.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}, {formatMoney(service.price)}
                      </option>
                    ))}
                  </select>
                </label>
                <TextField
                  label="Сколько"
                  name="quantity"
                  type="number"
                  min={1}
                  max={99}
                  defaultValue={1}
                />
              </div>
            </ActionForm>
          </div>
        </details>
      )}
    </section>
  );
}

