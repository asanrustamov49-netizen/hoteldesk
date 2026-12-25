import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { DemoLogin } from "@/modules/auth/components/demo-login";
import { BookingLoading, GuestBooking } from "@/modules/requests/components/guest-booking";

export const metadata: Metadata = {
  title: { absolute: "Забронировать номер в Бишкеке или на Иссык-Куле — HotelDesk" },
  description: "Выберите гостиницу, даты и номер. Заявку подтвердит ресепшен, оплата на месте.",
};

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <div className="bg-cherry-deep text-white">
        <header className="page-width flex items-center justify-between py-4 lg:px-8">
          <Logo light />
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium underline underline-offset-4 hover:bg-white/10"
          >
            Вход для сотрудников
          </Link>
        </header>
        <div className="page-width flex flex-col gap-3 pt-6 pb-28 sm:pt-10 lg:px-8">
          <h1 className="max-w-3xl text-4xl leading-tight font-bold sm:text-5xl">
            Номер в Бишкеке или на Иссык-Куле
          </h1>
          <p className="max-w-xl text-lg text-on-cherry">
            Выберите гостиницу и даты, оставьте имя и телефон. Платить заранее не нужно.
          </p>
        </div>
      </div>
      <main className="page-width -mt-20 flex flex-col gap-10 pb-14 lg:px-8">
        <Suspense fallback={<BookingLoading />}>
          <GuestBooking searchParams={searchParams} />
        </Suspense>
      </main>
      <footer className="mt-auto border-t border-border bg-surface">
        <div className="page-width grid gap-8 py-10 sm:grid-cols-2 lg:px-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-bold">А так это видит гостиница</h2>
            <p className="max-w-md text-muted">
              Заявки приходят на ресепшен. Там же шахматка номеров, заселение, счета и отчёты
              двух гостиниц.
            </p>
          </div>
          <Suspense>
            <DemoLogin />
          </Suspense>
        </div>
      </footer>
    </>
  );
}
