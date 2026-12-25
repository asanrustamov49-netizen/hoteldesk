import type { Metadata } from "next";
import { formatMoment } from "@/lib/format/date";
import { auditNames } from "@/modules/audit/actions-list";
import { listAudit } from "@/modules/audit/server/audit";
import { requireAdmin } from "@/modules/auth/server/current-user";

export const metadata: Metadata = { title: "Журнал" };

export default async function JournalPage() {
  const { hotel } = await requireAdmin();
  const lines = await listAudit(hotel.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Журнал</h1>
        <p className="text-muted">{hotel.name}: последние 50 действий</p>
      </div>
      {lines.length === 0 ? (
        <p>В этой гостинице действий ещё не было.</p>
      ) : (
        <ul className="divide-y divide-border rounded-panel border border-border bg-surface px-5">
          {lines.map((line) => (
            <li key={line.id} className="flex flex-wrap gap-x-4 py-3">
              <time dateTime={line.at.toISOString()} className="w-36 tabular-nums text-muted">
                {formatMoment(line.at)}
              </time>
              <span className="font-medium">{auditNames[line.action]}</span>
              {line.subject && <span>{line.subject}</span>}
              <span className="text-muted">{line.userName}</span>
              {line.reason && <span>Причина: {line.reason}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
