import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { findUser, SESSION_DAYS, type StaffUser } from "./sessions";

const COOKIE_NAME = "hoteldesk_session";

export const readToken = async () => (await cookies()).get(COOKIE_NAME)?.value;

export async function saveToken(token: string): Promise<void> {
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function dropToken(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** Один запрос к базе на одну страницу. */
export const getUser = cache(async (): Promise<StaffUser | null> => {
  const token = await readToken();
  return token ? findUser(token) : null;
});

export async function requireUser(): Promise<StaffUser> {
  return (await getUser()) ?? redirect("/login");
}

export async function requireAdmin(): Promise<StaffUser> {
  const user = await requireUser();
  return user.role === "admin" ? user : redirect("/today");
}
