import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { DemoLogin } from "@/modules/auth/components/demo-login";

export default function HomePage() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold">Две гостиницы, одна стойка</h1>
        <p className="text-lg text-muted">{siteConfig.description}</p>
        <p className="text-sm text-muted">
          Учебный проект в разработке: готовы номера, гости и брони, следующими будут заселение и счёт.
        </p>
      </div>
      <Suspense>
        <DemoLogin />
      </Suspense>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center self-start font-medium text-cherry underline underline-offset-4"
      >
        Войти по телефону
      </Link>
    </>
  );
}
