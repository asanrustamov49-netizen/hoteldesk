import type { Metadata } from "next";
import { formatToday } from "@/lib/format/date";
import { requireUser } from "@/modules/auth/server/current-user";

export const metadata: Metadata = { title: "Сегодня" };

export default async function TodayPage() {
  const { hotel } = await requireUser();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">{formatToday(new Date())}</h1>
        <p className="text-muted">
          {hotel.name}, {hotel.city}
        </p>
      </div>
      <section className="rounded-panel border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold">Номеров пока нет</h2>
        <p className="mt-1 max-w-prose text-muted">
          Здесь появятся заезды, выезды и номера к уборке, когда будут готовы
          номера и брони.
        </p>
      </section>
    </div>
  );
}
