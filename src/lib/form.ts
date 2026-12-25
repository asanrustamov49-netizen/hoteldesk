import type { z } from "zod";

/** Ответ действия формы: текст ошибки или подтверждение. */
export type FormResult = { error?: string; done?: string };

export type FormAction = (form: FormData) => Promise<FormResult>;

export const firstError = (error: z.ZodError): FormResult => ({
  error: error.issues[0].message,
});
