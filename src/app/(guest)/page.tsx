import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { DemoLogin } from "@/modules/auth/components/demo-login";
import { BookingLoading, GuestBooking } from "@/modules/requests/components/guest-booking";
import { HeroScene } from "@/modules/requests/components/hero-scene";

export const metadata: Metadata = {
  title: { absolute: "Забронировать номер в Бишкеке или на Иссык-Куле — HotelDesk" },
  description: "Выберите гостиницу, даты и номер. Заявку подтвердит ресепшен, оплата на месте.",
};

const links = [
  ["#hotels", "Гостиницы"],
  ["#rooms", "Номера и цены"],
  ["#steps", "Как забронировать"],
];
const promises = [
  ["wallet", "Оплата на месте"],
  ["check", "Без регистрации"],
  ["phone", "Перезвоним и подтвердим"],
] as const;

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="page-width flex min-h-16 items-center gap-2 lg:px-8">
          <Link href="/" className="mr-auto flex min-h-11 items-center">
            <Logo />
          </Link>
          <nav aria-label="На этой странице" className="hidden md:flex">
            {links.map(([href, name]) => (
              <a
                key={href}
                href={href}
                className="inline-flex min-h-11 items-center rounded-xl px-4 font-medium hover:bg-tint hover:text-cherry-deep"
              >
                {name}
              </a>
            ))}
          </nav>
          <Link href="/login" className={`${buttonClass("outline")} max-sm:px-4`}>
            <Icon name="staff" className="size-5 text-cherry" />
            <span>
              Вход<span className="max-sm:sr-only"> для сотрудников</span>
            </span>
          </Link>
        </div>
      </header>
      <section
        aria-labelledby="banner"
        className="relative isolate flex min-h-152 flex-col overflow-hidden bg-[#2b1040] text-white sm:min-h-144"
      >
        <HeroScene />
        <div className="page-width relative flex flex-col items-start gap-5 pt-10 pb-64 sm:pt-14 lg:px-8">
          <h1
            id="banner"
            className="max-w-2xl text-4xl leading-[1.1] font-extrabold sm:text-6xl"
          >
            Горы или озеро? Номер ждёт вас
          </h1>
          <p className="max-w-lg text-lg sm:text-xl">
            «Арча» в центре Бишкека и «Толкун» на берегу Иссык-Куля. Заявка за минуту.
          </p>
          <ul className="flex flex-wrap gap-2">
            {promises.map(([icon, text]) => (
              <li
                key={text}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#3d1240] px-4 font-medium"
              >
                <Icon name={icon} className="size-5 text-brass" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <main className="page-width relative -mt-24 pb-16 lg:px-8">
        <Suspense fallback={<BookingLoading />}>
          <GuestBooking searchParams={searchParams} />
        </Suspense>
      </main>
      <footer className="mt-auto bg-lake-tint">
        <div className="page-width grid items-center gap-8 py-10 sm:grid-cols-2 lg:px-8">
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
