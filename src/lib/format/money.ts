const format = new Intl.NumberFormat("ru", { maximumFractionDigits: 2 });

/** Только для показа: суммы считает база. */
export const formatMoney = (amount: string | number) =>
  `${format.format(Number(amount))} сом`;
