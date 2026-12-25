export const methodNames = {
  cash: "Наличные",
  card: "Карта",
  transfer: "Перевод",
} as const;
export type PayMethod = keyof typeof methodNames;

export const kindNames = { payment: "Оплата", refund: "Возврат" } as const;
export type PayKind = keyof typeof kindNames;
