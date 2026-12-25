"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { sections, sectionsFor } from "../sections";
import type { Role } from "../server/sessions";

export function SideNav({ role }: { role: Role }) {
  const path = usePathname();

  return (
    <nav aria-label="Разделы" className="flex flex-col gap-3">
      {sectionsFor(role).map((group) => (
        <div key={group.name}>
          <p className="px-3 pb-1 text-sm font-semibold text-muted">{group.name}</p>
          <ul className="flex flex-col gap-0.5">
            {group.links.map(({ href, name, icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={path.startsWith(href) ? "page" : undefined}
                  className="flex min-h-10 items-center gap-3 rounded-xl px-3 font-medium hover:bg-tint aria-[current]:bg-cherry aria-[current]:font-semibold aria-[current]:text-white [&>svg]:text-cherry aria-[current]:[&>svg]:text-white"
                >
                  <Icon name={icon} />
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** На телефоне меню внизу экрана, под большим пальцем. */
export function TabBar() {
  const path = usePathname();
  const daily = sections[0].links;
  const isDaily = daily.some(({ href }) => path.startsWith(href));
  const links = [...daily, { href: "/more", name: "Ещё", icon: "more" as const }];

  return (
    <nav
      aria-label="Разделы"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      {links.map(({ href, name, icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) || (href === "/more" && !isDaily) ? "page" : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted aria-[current]:font-bold aria-[current]:text-cherry"
        >
          <Icon name={icon} className="size-6" />
          {name}
        </Link>
      ))}
    </nav>
  );
}
