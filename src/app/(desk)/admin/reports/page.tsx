import type { Metadata } from "next";
import Form from "next/form";
import { DateField } from "@/components/ui/date-field";
import { PageHead } from "@/components/ui/page-head";
import { addDays, countNights, getToday } from "@/lib/dates";
import { formatMoney } from "@/lib/format/money";
import { formatDay } from "@/lib/format/stay";
import { requireAdmin } from "@/modules/auth/server/current-user";
import { dateSchema } from "@/modules/bookings/schemas";
import { getPeriodReport, listTakings } from "@/modules/reports/server/reports";

export const metadata: Metadata = { title: "Отчёты" };

const MAX_DAYS = 366;

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const { hotel } = await requireAdmin();
  const params = await searchParams;
  const today = getToday();
  const from = dateSchema.safeParse(params.from).data ?? addDays(today, -29);
  const to = dateSchema.safeParse(params.to).data ?? today;
  const length = countNights(from, to);
  const isWrong = length < 0 || length >= MAX_DAYS;

  const [report, takings] = isWrong
    ? [null, []]
    : await Promise.all([
        getPeriodReport(hotel.id, from, to),
        listTakings(hotel.id, from, to),
      ]);
  const load = report?.available ? (report.sold / report.available) * 100 : 0;
  const cell = "py-2.5 pl-4 text-right tabular-nums";

  return (
    <div className="flex flex-col gap-6">
      <PageHead title="Отчёты" hint="Загрузка номеров и деньги за выбранный период." />
      <Form action="/admin/reports" key={`${from}${to}`} className="grid max-w-md grid-cols-2 gap-4">
        <DateField label="С какого дня" name="from" defaultValue={from} auto />
        <DateField label="По какой день" name="to" defaultValue={to} auto />
      </Form>
      {!report ? (
        <p role="alert" className="text-danger">
          Выберите период до года, где первая дата раньше второй.
        </p>
      ) : (
        <>
          <section className="panel grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
            <div>
              <h2 className="text-muted">Загрузка</h2>
              <p className="text-5xl font-bold tabular-nums">{Math.round(load)}%</p>
              <p className="text-sm text-muted">
                продано {report.sold} из {report.available} ночей
              </p>
            </div>
            <dl className="grid content-center gap-2">
              {[
                ["Начислено за проживание", report.stay],
                ["Начислено за услуги", report.services],
                [
                  "Средняя цена ночи",
                  report.sold ? Math.round(Number(report.stay) / report.sold) : 0,
                ],
              ].map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4">
                  <dt>{name}</dt>
                  <dd className="font-semibold tabular-nums">{formatMoney(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section
            tabIndex={0}
            aria-labelledby="takings"
            className="panel overflow-x-auto"
          >
            <h2 id="takings" className="text-lg font-semibold">Поступления по дням</h2>
            {takings.length > 0 ? (
              <table className="mt-2 w-full min-w-md">
                <thead className="text-sm text-muted">
                  <tr>
                    <th className="py-2 text-left font-normal">День</th>
                    <th className={`${cell} font-normal`}>Наличные</th>
                    <th className={`${cell} font-normal`}>Карта</th>
                    <th className={`${cell} font-normal`}>Перевод</th>
                    <th className={`${cell} font-normal`}>Всего</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {takings.map((line) => (
                    <tr key={line.day}>
                      <th className="py-2.5 text-left font-medium">{formatDay(line.day)}</th>
                      <td className={cell}>{formatMoney(line.cash)}</td>
                      <td className={cell}>{formatMoney(line.card)}</td>
                      <td className={cell}>{formatMoney(line.transfer)}</td>
                      <td className={`${cell} font-semibold`}>{formatMoney(line.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-1 text-muted">За эти дни оплат не было.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
