import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DemoLogin } from "@/modules/auth/components/demo-login";
import { LoginForm } from "@/modules/auth/components/login-form";
import { getUser } from "@/modules/auth/server/current-user";

export const metadata: Metadata = { title: "Вход", robots: { index: false } };

async function SkipIfSignedIn() {
  if (await getUser()) redirect("/today");
  return null;
}

export default function LoginPage() {
  return (
    <>
      <Suspense>
        <SkipIfSignedIn />
      </Suspense>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Вход для сотрудников</h1>
        <p className="text-muted">Пароль выдаёт администратор гостиницы.</p>
      </div>
      <LoginForm />
      <Suspense>
        <DemoLogin />
      </Suspense>
    </>
  );
}
