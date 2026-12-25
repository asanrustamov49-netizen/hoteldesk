import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { buttonClass } from "@/components/ui/button";
import { ModalButton } from "@/components/ui/modal-button";
import { TextField } from "@/components/ui/text-field";
import { formatDay, formatNights, formatPeople } from "@/lib/format/stay";
import { changeNightPrice, finishBooking } from "../actions";
import type { Nights } from "../nights";
import type { BookingLine } from "../server/bookings";
import { CheckInForm, CheckOutForm } from "./check-forms";

function CloseForm({ id, move }: { id: string; move: "cancel" | "noShow" }) {
  return (
    <ActionForm
      action={finishBooking}
      submit={move === "cancel" ? "Отменить бронь" : "Отметить незаезд"}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="move" value={move} />
      <p className="text-muted">
        Номер освободится на эти даты. Вернуть бронь будет нельзя, только создать
        новую.
      </p>
      <TextField
        label="Причина"
        name="reason"
        maxLength={200}
        defaultValue={move === "noShow" ? "Гость не приехал" : ""}
      />
      <TextField label="Удержать, сом" name="retention" inputMode="decimal" defaultValue="0" />
    </ActionForm>
  );
}

const fact = "text-sm text-muted";

export function StayPanel({
  booking,
  nights,
  today,
  isAdmin,
}: {
  booking: BookingLine;
  nights: Nights[];
  today: string;
  isAdmin: boolean;
}) {
  const { id, status } = booking;
  const isBooked = status === "booked";
  const isLiving = status === "checked_in";

  return (
    <section className="panel flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Проживание</h2>
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className={fact}>Заезд</dt>
          <dd className="text-lg font-semibold">{formatDay(booking.from)}</dd>
        </div>
        <div>
          <dt className={fact}>Выезд</dt>
          <dd className="text-lg font-semibold">
            {formatDay(booking.to)}
            {isLiving && booking.to < today && (
              <span className="block text-sm text-danger">просрочен</span>
            )}
          </dd>
        </div>
        <div>
          <dt className={fact}>Номер</dt>
          <dd className="font-semibold">
            {booking.room}, {booking.typeName}
          </dd>
        </div>
        <div>
          <dt className={fact}>Гостей</dt>
          <dd className="font-semibold">
            {formatPeople(booking.people)}, {formatNights(booking.from, booking.to)}
          </dd>
        </div>
      </dl>
      {booking.comment && <p>Комментарий: {booking.comment}</p>}
      {booking.cancelReason && <p>Причина: {booking.cancelReason}</p>}

      {(isBooked || isLiving) && (
        <div className="flex flex-wrap gap-3 border-t border-border pt-4">
          {isBooked && booking.from <= today && (
            <CheckInForm id={id} isClean={booking.isClean} />
          )}
          {isLiving && (
            <>
              <ModalButton label="Выселить" look="brass" title={`Выселить: ${booking.guestName}`}>
                <CheckOutForm
                  id={id}
                  nights={nights}
                  balance={booking.balance}
                  today={today}
                  isAdmin={isAdmin}
                />
              </ModalButton>
              <Link href={`/bookings/${id}/extend`} className={buttonClass("outline")}>
                Продлить
              </Link>
              {booking.to > today && (
                <Link href={`/bookings/${id}/move`} className={buttonClass("outline")}>
                  Переселить
                </Link>
              )}
            </>
          )}
          {isBooked && (
            <Link href={`/bookings/${id}/edit`} className={buttonClass("outline")}>
              Изменить даты или номер
            </Link>
          )}
          {isAdmin && (
            <ModalButton
              label="Изменить цену"
              title="Цена за ночь"
              hint={isLiving ? "Прошедшие ночи останутся по старой цене." : undefined}
            >
              <ActionForm action={changeNightPrice} submit="Сохранить цену">
                <input type="hidden" name="id" value={id} />
                <TextField
                  label="Цена за ночь, сом"
                  name="price"
                  inputMode="decimal"
                  defaultValue={Number(booking.price)}
                />
                <TextField label="Причина" name="reason" maxLength={200} />
              </ActionForm>
            </ModalButton>
          )}
          {isBooked && booking.from < today && (
            <ModalButton label="Гость не приехал">
              <CloseForm id={id} move="noShow" />
            </ModalButton>
          )}
          {isBooked && (
            <ModalButton label="Отменить бронь" title="Отменить бронь?">
              <CloseForm id={id} move="cancel" />
            </ModalButton>
          )}
        </div>
      )}
    </section>
  );
}
