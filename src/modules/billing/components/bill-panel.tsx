import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { RequestKey } from "@/components/shared/request-key";
import { buttonClass } from "@/components/ui/button";
import { ModalButton } from "@/components/ui/modal-button";
import { SelectField } from "@/components/ui/select-field";
import { Stepper } from "@/components/ui/stepper";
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
        <SelectField label="Способ" name="method" options={Object.entries(methodNames)} />
      </div>
    </ActionForm>
  );
}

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
          className={buttonClass("outline")}
        >
          Печать счёта
        </Link>
      </div>
      <BillTable
        bill={bill}
        nights={nights}
        isClosed={status === "cancelled" || status === "no_show"}
        extra={(what, lineId) =>
          isAdmin && (
            <ModalButton
              label="Отменить строку"
              title="Отменить строку счёта"
              hint="Строка останется видна зачёркнутой, но в сумму не войдёт."
              look="quiet"
              className="mt-1 min-h-9! px-3! text-sm"
            >
              <ActionForm action={cancelLine} submit="Отменить строку">
                <input type="hidden" name="bookingId" value={bookingId} />
                <input type="hidden" name="lineId" value={lineId} />
                <input type="hidden" name="what" value={what} />
                <TextField label="Причина" name="reason" maxLength={200} />
              </ActionForm>
            </ModalButton>
          )
        }
      />
      <div className="flex flex-wrap gap-3">
        {(balance > 0 || canAdd) && (
          <ModalButton
            label="Принять оплату"
            look="main"
            hint={balance > 0 ? `Осталось оплатить ${formatMoney(balance)}.` : undefined}
          >
            <PaymentForm bookingId={bookingId} kind="payment" amount={balance} />
          </ModalButton>
        )}
        {canAdd && offered.length > 0 && (
          <ModalButton label="Добавить услугу">
            <ActionForm action={putService} submit="Добавить в счёт">
              <input type="hidden" name="bookingId" value={bookingId} />
              <RequestKey />
              <SelectField
                label="Услуга"
                name="serviceId"
                options={offered.map(
                  ({ id, name, price }) => [id, `${name}, ${formatMoney(price)}`] as const,
                )}
              />
              <Stepper label="Сколько" name="quantity" max={99} />
            </ActionForm>
          </ModalButton>
        )}
        {Number(bill.paid) > 0 && (
          <ModalButton
            label="Вернуть деньги"
            title="Вернуть деньги гостю"
            look={balance < 0 ? "main" : "outline"}
          >
            <PaymentForm bookingId={bookingId} kind="refund" amount={-balance} />
          </ModalButton>
        )}
      </div>
    </section>
  );
}
