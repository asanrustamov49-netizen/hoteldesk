import { z } from "zod";

/** Сумма как строка: деньги не проходят через дробные числа. */
export const moneySchema = z
  .string("Введите сумму")
  .trim()
  .regex(/^\d{1,7}([.,]\d{1,2})?$/, "Введите сумму числом, например 3200")
  .transform((value) => value.replace(",", "."));

export const reasonSchema = z
  .string("Укажите причину")
  .trim()
  .min(1, "Укажите причину")
  .max(200, "Причина длиннее 200 знаков");
