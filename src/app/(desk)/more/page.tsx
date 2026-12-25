import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Tile } from "@/components/ui/tile";
import { PageHead } from "@/components/ui/page-head";
import { logout } from "@/modules/auth/actions";
import { roleNames } from "@/modules/auth/roles";
import { sectionsFor, tabLinks } from "@/modules/auth/sections";
import { requireUser } from "@/modules/auth/server/current-user";

export const metadata: Metadata = { title: "Ещё" };

/** Редкие разделы, которым не хватило места в меню телефона. */
export default async function MorePage() {
  const { name, role } = await requireUser();

  return (
    <div className="flex flex-col gap-6">
      <PageHead title="Ещё" hint={`${name}, ${roleNames[role].toLowerCase()}`} />
      {sectionsFor(role)
        .map((group) => ({
          ...group,
          links: group.links.filter((link) => !tabLinks.includes(link)),
        }))
        .map((group) => (
          <section key={group.name} className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">{group.name}</h2>
            <ul className="panel divide-y divide-border py-1">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="flex min-h-14 items-center gap-3 font-medium">
                    <Tile icon={link.icon} tone={group.tone} />
                    <span className="flex-1">{link.name}</span>
                    <Icon name="next" className="size-5 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      <form action={logout}>
        <button className={buttonClass("outline")}>
          <Icon name="exit" />
          Выйти
        </button>
      </form>
    </div>
  );
}
