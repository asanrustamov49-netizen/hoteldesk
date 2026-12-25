export const statusNames = {
  booked: "Бронь",
  checked_in: "Живёт",
  checked_out: "Выехал",
  cancelled: "Отменена",
  no_show: "Не приехал",
} as const;

export type BookingStatus = keyof typeof statusNames;

/** Единственные разрешённые переходы (ТЗ, 5.4). */
const transitions = {
  checkIn: { from: "booked", to: "checked_in" },
  cancel: { from: "booked", to: "cancelled" },
  noShow: { from: "booked", to: "no_show" },
  checkOut: { from: "checked_in", to: "checked_out" },
} as const satisfies Record<string, { from: BookingStatus; to: BookingStatus }>;

export type BookingMove = keyof typeof transitions;

export function nextStatus(
  status: BookingStatus,
  move: BookingMove,
): BookingStatus | null {
  const { from, to } = transitions[move];
  return status === from ? to : null;
}

export const bookingErrors = {
  busy: "Номер уже занят на эти даты. Выберите другой.",
  capacity: "Столько гостей в этот номер не поместится.",
  past: "Заезд не может быть раньше сегодняшнего дня.",
  missing: "Номер или гость не найдены. Обновите страницу.",
  outdated: "Бронь уже изменилась. Обновите страницу.",
} as const;

export type BookingError = keyof typeof bookingErrors;
