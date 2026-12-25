"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/today", name: "Сегодня" },
  { href: "/bookings", name: "Брони" },
  { href: "/guests", name: "Гости" },
  { href: "/rooms", name: "Номера" },
];

/** На телефоне меню внизу экрана, под большим пальцем. */
export function DeskNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const links = isAdmin
    ? [...sections, { href: "/admin/journal", name: "Журнал" }]
    : sections;

  return (
    <nav
      aria-label="Разделы"
      className="flex max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:border-border max-md:bg-surface"
    >
      {links.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) ? "page" : undefined}
          className="inline-flex min-h-14 items-center justify-center px-3 font-medium hover:bg-tint aria-[current]:font-semibold aria-[current]:text-cherry aria-[current]:shadow-[inset_0_-3px_var(--cherry)] max-md:flex-1 max-md:px-0 max-md:text-sm max-md:aria-[current]:shadow-[inset_0_3px_var(--cherry)]"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
