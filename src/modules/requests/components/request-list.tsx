import { formatPhone } from "@/lib/format/phone";
import { ActionForm } from "@/components/shared/action-form";
import { ModalButton } from "@/components/ui/modal-button";
import { TextField } from "@/components/ui/text-field";
import { formatMoment } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights, formatPeople } from "@/lib/format/stay";
import { confirmRequest, refuseRequest } from "../actions";
import type { RequestLine } from "../server/requests";

/** Почему заявку уже нельзя подтвердить. */
function getObstacle({ from, free }: RequestLine, today: string) {
  if (from < today) return "Дата заезда уже прошла";
  return free ? null : "Свободных номеров этой категории на эти даты нет";
}

export function RequestList({ requests, today }: { requests: RequestLine[]; today: string }) {
  return (
    <ul className="flex flex-col gap-4">
      {requests.map((line) => {
        const obstacle = getObstacle(line, today);
        return (
          <li
            key={line.id}
            className="panel flex flex-col justify-between gap-5 lg:flex-row lg:items-center"
          >
            <div className="flex min-w-0 flex-col gap-3">
              <div>
                <h2 className="text-xl font-bold">{line.name}</h2>
                <p className="flex flex-wrap items-center gap-x-4 text-muted">
                  <a
                    href={`tel:${line.phone}`}
                    className="inline-flex min-h-11 items-center text-lg font-semibold text-cherry underline underline-offset-4"
                  >
                    {formatPhone(line.phone)}
                  </a>
                  <span>
                    Заявка {line.number}, {formatMoment(line.createdAt)}
                  </span>
                </p>
              </div>
              <p>
                <b>
                  {formatDay(line.from)} – {formatDay(line.to)}
                </b>
                , {formatNights(line.from, line.to)}, {formatPeople(line.people)}
                <span className="block">
                  {line.typeName}, <b className="whitespace-nowrap">{formatMoney(line.total)}</b>
                </span>
              </p>
              {line.comment && <p className="break-words">Пожелания: {line.comment}</p>}
              <p className={obstacle ? "font-semibold text-danger" : "text-muted"}>
                {obstacle ?? `Свободно номеров: ${line.free}`}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-start gap-3">
              {!obstacle && (
                <ActionForm action={confirmRequest} submit="Подтвердить" look="main">
                  <input type="hidden" name="id" value={line.id} />
                </ActionForm>
              )}
              <ModalButton
                label="Отклонить"
                ariaLabel={`Отклонить: ${line.name}`}
                title="Отклонить заявку"
                hint="Сайт гостю не пишет. Позвоните и предложите другие даты или номер."
              >
                <ActionForm action={refuseRequest} submit="Отклонить заявку">
                  <input type="hidden" name="id" value={line.id} />
                  <TextField
                    label="Причина"
                    name="reason"
                    maxLength={200}
                    autoComplete="off"
                    placeholder="Нет мест на эти даты"
                    required
                  />
                </ActionForm>
              </ModalButton>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
