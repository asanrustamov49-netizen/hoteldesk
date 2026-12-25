"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { Tile } from "@/components/ui/tile";
import { sectionsFor, tabLinks } from "../sections";
import type { Role } from "../server/sessions";

/** Сколько заявок ждут ответа. */
function Waiting({ count, className }: { count: number; className: string }) {
  if (!count) return null;
  return (
    <span
      className={`grid h-6 min-w-6 place-items-center rounded-full bg-brass px-1.5 text-sm font-bold text-foreground ${className}`}
    >
      <span className="sr-only">новых: </span>
      {count}
    </span>
  );
}

export function SideNav({ role, requests }: { role: Role; requests: number }) {
  const path = usePathname();

  return (
    <nav aria-label="Разделы" className="sliding flex flex-col gap-1.5">
      {sectionsFor(role).map((group) => (
        <div key={group.name}>
          <p className="px-3 pb-0.5 text-sm font-semibold text-muted">{group.name}</p>
          <ul className="flex flex-col gap-0.5">
            {group.links.map(({ href, name, icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={path.startsWith(href) ? "page" : undefined}
                  className="flex min-h-10 items-center gap-3 rounded-xl px-2 font-medium hover:bg-tint aria-[current]:bg-cherry aria-[current]:font-semibold aria-[current]:text-white"
                >
                  <Tile icon={icon} tone={group.tone} />
                  {name}
                  {href === "/requests" && <Waiting count={requests} className="ml-auto" />}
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
export function TabBar({ requests }: { requests: number }) {
  const path = usePathname();
  const isDaily = tabLinks.some(({ href }) => path.startsWith(href));
  const links = [...tabLinks, { href: "/more", name: "Ещё", icon: "more" as const }];

  return (
    <nav
      aria-label="Разделы"
      className="tab-bar sliding fixed inset-x-0 bottom-0 z-10 flex border-t border-border bg-surface px-1 pb-[env(safe-area-inset-bottom)] [--pill:var(--tint)] lg:hidden print:hidden"
    >
      {links.map(({ href, name, icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) || (href === "/more" && !isDaily) ? "page" : undefined}
          className="relative my-1 flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-medium text-muted aria-[current]:bg-tint aria-[current]:font-bold aria-[current]:text-cherry"
        >
          <Icon name={icon} className="size-6" />
          {name}
          {href === "/requests" && (
            <Waiting count={requests} className="absolute top-1 left-1/2 ml-1" />
          )}
        </Link>
      ))}
    </nav>
  );
}
