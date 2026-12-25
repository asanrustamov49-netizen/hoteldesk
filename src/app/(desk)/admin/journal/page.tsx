import type { Metadata } from "next";
import { Pager } from "@/components/shared/pager";
import { PageHead } from "@/components/ui/page-head";
import { formatMoment } from "@/lib/format/date";
import { auditNames } from "@/modules/audit/actions-list";
import { Changes } from "@/modules/audit/components/changes";
import { listAudit } from "@/modules/audit/server/audit";
import { requireAdmin } from "@/modules/auth/server/current-user";
import { listSchema } from "@/modules/bookings/schemas";

export const metadata: Metadata = { title: "Журнал" };

export default async function JournalPage({ searchParams }: PageProps<"/admin/journal">) {
  const { hotel } = await requireAdmin();
  const { page } = listSchema.parse(await searchParams);
  const { lines, hasMore } = await listAudit(hotel.id, { page });

  return (
    <div className="flex flex-col gap-6">
      <PageHead title="Журнал" hint="Кто и когда что изменил. Записи нельзя удалить." />
      {lines.length === 0 ? (
        <p className="text-muted">Здесь действий ещё не было.</p>
      ) : (
        <ul className="panel divide-y divide-border py-1">
          {lines.map((line) => (
            <li key={line.id} className="grid gap-x-4 py-3 sm:grid-cols-[9rem_1fr_auto]">
              <time dateTime={line.at.toISOString()} className="tabular-nums text-muted">
                {formatMoment(line.at)}
              </time>
              <div>
                <span className="font-medium">{auditNames[line.action]}</span>
                {line.subject && `, ${line.subject}`}
                <Changes line={line} />
              </div>
              <span className="text-muted">{line.userName}</span>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} hasMore={hasMore} hrefOf={(next) => `/admin/journal?page=${next}`} />
    </div>
  );
}
