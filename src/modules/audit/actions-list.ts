export const auditNames = {
  login: "Вход в систему",
  "booking.create": "Новая бронь",
  "booking.change": "Бронь изменена",
  "booking.cancel": "Бронь отменена",
  "guest.change": "Карточка гостя изменена",
  "room.create": "Новый номер",
  "room.retire": "Номер выведен из работы",
  "room.clean": "Номер убран",
  "room.dirty": "Номеру нужна уборка",
  "repair.start": "Номер закрыт на ремонт",
  "repair.end": "Ремонт окончен",
  "type.create": "Новая категория",
  "type.price": "Цена категории изменена",
} as const;

export type AuditAction = keyof typeof auditNames;
