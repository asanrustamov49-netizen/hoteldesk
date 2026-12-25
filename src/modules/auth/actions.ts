"use server";

import { ipAddress } from "@vercel/functions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hotelIdSchema, loginSchema, roleSchema } from "./schemas";
import { dropToken, readToken, saveToken } from "./server/current-user";
import { loginAsDemo, loginByPhone, type LoginResult } from "./server/login";
import { endSession, openHotel } from "./server/sessions";

export type LoginState = {
  phone?: string;
  message?: string;
  errors?: { phone?: string[]; password?: string[] };
};

const messages = {
  wrong: "Телефон или пароль не подходят. Проверьте их и попробуйте ещё раз.",
  limited: "Слишком много попыток. Подождите 15 минут.",
};

const readIp = async () => ipAddress(await headers()) ?? null;

async function finish(result: LoginResult): Promise<string> {
  if ("error" in result) return messages[result.error];
  const previous = await readToken();
  if (previous) await endSession(previous);
  await saveToken(result.token);
  redirect("/today");
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const phone = String(form.get("phone") ?? "");
  const input = loginSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { phone, errors: z.flattenError(input.error).fieldErrors };
  }
  const result = await loginByPhone(
    input.data.phone,
    input.data.password,
    await readIp(),
  );
  return { phone, message: await finish(result) };
}

export async function demoLogin(
  _: LoginState,
  form: FormData,
): Promise<LoginState> {
  const role = roleSchema.parse(form.get("role"));
  const result = await loginAsDemo(role, await readIp());
  if ("error" in result && result.error === "wrong") {
    return { message: "Демо-вход сейчас выключен." };
  }
  return { message: await finish(result) };
}

export async function switchHotel(form: FormData): Promise<void> {
  const token = await readToken();
  if (!token) redirect("/login");
  await openHotel(token, hotelIdSchema.parse(form.get("hotelId")));
  // Открытая страница могла показывать данные прошлой гостиницы.
  revalidatePath("/", "layout");
  redirect("/today");
}

export async function logout(): Promise<void> {
  const token = await readToken();
  if (token) await endSession(token);
  await dropToken();
  redirect("/login");
}
