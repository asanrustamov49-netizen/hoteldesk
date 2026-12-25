import { countNights } from "@/lib/dates";
import { formatMoney } from "@/lib/format/money";
import { formatNights } from "@/lib/format/stay";
import type { StaySearchInput } from "../search";
import type { FreeRoom } from "../server/periods";

/** Свободные номера с ценой за всё проживание. */
export function RoomChoice({
  rooms,
  stay,
  chosenId,
  title,
}: {
  rooms: FreeRoom[];
  stay: StaySearchInput;
  chosenId?: string;
  title?: string;
}) {
  const nights = countNights(stay.from, stay.to);

  return (
    <fieldset>
      <input type="hidden" name="from" value={stay.from} />
      <input type="hidden" name="to" value={stay.to} />
      <input type="hidden" name="people" value={stay.people} />
      <legend className="mb-3 text-lg font-semibold">
        {title ?? "Свободные номера"}, цена за {formatNights(stay.from, stay.to)}
      </legend>
      <div className="-m-1 grid max-h-80 gap-2 overflow-y-auto p-1 sm:grid-cols-2">
        {rooms.map((room) => (
          <label
            key={room.id}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-border-strong p-3 hover:border-cherry has-checked:border-cherry has-checked:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cherry"
          >
            <input
              type="radio"
              name="roomId"
              value={room.id}
              defaultChecked={room.id === chosenId}
              required
            />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {room.name}, {room.typeName}
              </span>
              <span className="block text-sm text-muted">
                {formatMoney(room.price)} за ночь
                {room.isLived
                  ? ", гость ещё не выехал"
                  : !room.isClean && ", не убран"}
              </span>
            </span>
            <span className="font-semibold tabular-nums">
              {formatMoney(Number(room.price) * nights)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
