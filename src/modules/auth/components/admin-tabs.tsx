"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/admin/reports", name: "Отчёты" },
  { href: "/admin/staff", name: "Сотрудники" },
  { href: "/admin/settings", name: "Настройки" },
  { href: "/admin/journal", name: "Журнал" },
];

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Управление" className="flex flex-wrap gap-1">
      {tabs.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-control px-3 hover:bg-tint aria-[current]:bg-tint aria-[current]:font-semibold aria-[current]:text-cherry-deep"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
