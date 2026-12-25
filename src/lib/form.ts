import type { z } from "zod";

/** Ответ действия формы: текст ошибки или подтверждение. */
export type FormResult = {
  error?: string;
  done?: string;
  /** Ответ нужно прочитать в окне: само оно не закроется. */
  keep?: boolean;
};

export type FormAction = (form: FormData) => Promise<FormResult>;

export const firstError = (error: z.ZodError): FormResult => ({
  error: error.issues[0].message,
});
