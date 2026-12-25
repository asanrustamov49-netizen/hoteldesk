import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export function Pager({
  page,
  hasMore,
  hrefOf,
}: {
  page: number;
  hasMore: boolean;
  hrefOf: (page: number) => string;
}) {
  if (page === 1 && !hasMore) return null;
  return (
    <nav aria-label="Страницы" className="flex gap-3">
      {page > 1 && (
        <Link href={hrefOf(page - 1)} className={buttonClass("outline")}>
          Назад
        </Link>
      )}
      {hasMore && (
        <Link href={hrefOf(page + 1)} className={buttonClass("outline")}>
          Дальше
        </Link>
      )}
    </nav>
  );
}
