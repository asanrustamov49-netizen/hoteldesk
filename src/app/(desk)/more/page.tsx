import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/auth/server/current-user";

export const metadata: Metadata = { title: "Ещё" };

const links = [
  { href: "/rooms", name: "Номера" },
  { href: "/services", name: "Услуги" },
];
const adminLinks = [
  { href: "/admin/reports", name: "Отчёты" },
  { href: "/admin/staff", name: "Сотрудники" },
  { href: "/admin/settings", name: "Настройки" },
  { href: "/admin/journal", name: "Журнал" },
];

/** Редкие разделы, которым не хватило места в меню телефона. */
export default async function MorePage() {
  const { role } = await requireUser();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Ещё</h1>
      <ul className="panel divide-y divide-border py-1">
        {(role === "admin" ? [...links, ...adminLinks] : links).map(({ href, name }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-14 items-center font-medium">
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
