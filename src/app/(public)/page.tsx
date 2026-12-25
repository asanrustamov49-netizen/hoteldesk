import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { DemoLogin } from "@/modules/auth/components/demo-login";

const features = [
  ["Шахматка", "Две недели на одном экране, на телефоне — день списком"],
  ["Без двойных броней", "Занять номер дважды не даст сама база данных"],
  ["Счёт", "Ночи, услуги, предоплаты и возвраты, остаток всегда верный"],
  ["Две гостиницы", "Свои номера, гости и деньги у каждой, один вход"],
];

export default function HomePage() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold">Две гостиницы, одна стойка</h1>
        <p className="text-lg text-muted">{siteConfig.description}</p>
      </div>
      <Suspense>
        <DemoLogin />
      </Suspense>
      <dl className="flex flex-col gap-3">
        {features.map(([name, text]) => (
          <div key={name}>
            <dt className="font-semibold">{name}</dt>
            <dd className="text-muted">{text}</dd>
          </div>
        ))}
      </dl>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center self-start font-medium text-cherry underline underline-offset-4"
      >
        Войти по телефону
      </Link>
    </>
  );
}
