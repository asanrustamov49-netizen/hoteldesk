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
  early: "Заселить можно в день заезда или позже.",
  late: "Срок проживания уже прошёл. Сначала измените даты.",
  occupied: "В номере ещё живёт прошлый гость. Сначала выселите его.",
  dirty: "Номер не убран. Отметьте уборку или подтвердите заселение на странице брони.",
  notLate: "Незаезд можно отметить на следующий день после даты заезда.",
  retention: "Удержание не может быть больше стоимости проживания.",
  sooner: "Новая дата выезда должна быть позже прежней.",
  overdue: "Срок проживания закончился. Сначала продлите его.",
  debt: "За гостем долг. Примите оплату.",
  debtReason: "За гостем долг. Примите оплату или укажите причину.",
  overstay: "Гость задержался. Выберите, как это учесть.",
  forbidden: "Это может только администратор.",
  refund: "Вернуть можно не больше внесённого.",
  voided: "Запись уже аннулирована.",
  answered: "На эту заявку уже ответили. Обновите страницу.",
  full: "На эти даты номеров этой категории не осталось. Позвоните гостю и предложите другой.",
  closed: "Проживание закончено, услуги больше не добавляются.",
} as const;

export type BookingError = keyof typeof bookingErrors;
