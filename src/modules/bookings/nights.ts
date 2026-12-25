import { addDays, countNights } from "@/lib/dates";

/** Подряд идущие ночи в одном номере по одной цене. */
export type Nights = {
  id: string;
  roomId: string;
  typeId: string;
  room: string;
  from: string;
  to: string;
  price: string;
};

/** Где гость сегодня: последний из начавшихся периодов. */
export const findCurrent = (stay: Nights[], today: string): Nights =>
  stay.findLast(({ from }) => from <= today) ?? stay[0];

/** При раннем выезде одна ночь оплачивается всегда. */
export const earliestEnd = (stay: Nights[], today: string): string => {
  const first = addDays(stay[0].from, 1);
  return today > first ? today : first;
};

/** Ночи до дня выезда; отменённые периоды в ответ не попадают. */
export const trimNights = (stay: Nights[], end: string): Nights[] =>
  stay
    .filter(({ from }) => from < end)
    .map((part) => (part.to > end ? { ...part, to: end } : part));

/** Только для показа: в счёте сумму считает база. */
export const sumNights = (stay: Nights[]): number =>
  stay.reduce(
    (sum, { from, to, price }) => sum + countNights(from, to) * Number(price),
    0,
  );
