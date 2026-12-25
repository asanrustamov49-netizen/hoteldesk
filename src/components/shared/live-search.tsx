"use client";

import Link from "next/link";
import { TextField } from "@/components/ui/text-field";
import { useSearch } from "./use-search";

export type SearchItem = { href: string; title: string; note: string };

/** Имена и телефоны не попадают в адрес страницы: ответ приходит действием. */
export function LiveSearch({
  label,
  search,
}: {
  label: string;
  search: (text: string) => Promise<SearchItem[]>;
}) {
  const { found, failed, run } = useSearch(search);

  return (
    <div className="flex flex-col gap-2">
      <TextField
        label={label}
        type="search"
        autoComplete="off"
        maxLength={100}
        onChange={(event) => run(event.target.value)}
        error={failed ? "Поиск не сработал. Попробуйте ещё раз." : undefined}
      />
      <div role="status">
        {found?.length === 0 && <p className="text-muted">Никого не нашли.</p>}
        {found && found.length > 0 && (
          <ul className="panel divide-y divide-border py-1">
            {found.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block py-3 hover:text-cherry">
                  <span className="font-semibold">{item.title}</span>
                  <span className="block text-sm text-muted">{item.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
