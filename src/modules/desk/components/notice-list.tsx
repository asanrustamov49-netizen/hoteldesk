import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatMoney } from "@/lib/format/money";
import { formatDay } from "@/lib/format/stay";
import { pickUrgent, type Notice, type NoticeKind } from "../server/notices";

const looks: Record<NoticeKind, { title: string; icon: IconName; tile: string }> = {
  request: { title: "Новая заявка", icon: "requests", tile: "bg-brass text-foreground" },
  lateDeparture: { title: "Не выехал в срок", icon: "exit", tile: "bg-coral-tint text-coral" },
  lateArrival: { title: "Не приехал в срок", icon: "enter", tile: "bg-coral-tint text-coral" },
  debt: { title: "Уехал с долгом", icon: "wallet", tile: "bg-coral-tint text-coral" },
  arrival: { title: "Заезд сегодня", icon: "enter", tile: "bg-lake-tint text-lake" },
  departure: { title: "Выезд сегодня", icon: "exit", tile: "bg-lake-tint text-lake" },
};

function describe({ kind, subject, from, to, balance }: Notice) {
  if (kind === "request") return `${subject}, ${formatDay(from)} – ${formatDay(to)}`;
  if (kind === "debt") return `Номер ${subject}, долг ${formatMoney(balance ?? 0)}`;
  if (kind === "lateArrival") return `Номер ${subject}, ждали ${formatDay(from)}`;
  if (kind === "lateDeparture") return `Номер ${subject}, выезд был ${formatDay(to)}`;
  return `Номер ${subject}`;
}

function Group({ title, notices }: { title: string; notices: Notice[] }) {
  if (!notices.length) return null;
  return (
    <section>
      <h3 className="px-2 pt-2 pb-1 text-sm font-semibold text-muted">{title}</h3>
      <ul>
        {notices.map((notice) => {
          const { title, icon, tile } = looks[notice.kind];
          return (
            <li key={notice.kind + notice.id}>
              <Link
                href={notice.kind === "request" ? "/requests" : `/bookings/${notice.id}`}
                className="flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 hover:bg-tint"
              >
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tile}`}>
                  <Icon name={icon} />
                </span>
                <span className="min-w-0 flex-1 text-sm leading-snug">
                  <span className="block text-base font-semibold">
                    {title}: {notice.name}
                  </span>
                  <span className="text-muted">{describe(notice)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function NoticeList({ notices }: { notices: Notice[] }) {
  const urgent = pickUrgent(notices);
  return (
    <>
      <h2 className="px-2 pt-1 text-xl font-bold">Уведомления</h2>
      {urgent.length === 0 && (
        <p className="flex items-center gap-2 px-2 py-2 text-muted">
          <Icon name="check" className="size-5 text-leaf" />
          Срочных дел нет.
        </p>
      )}
      <Group title="Нужно ответить или решить" notices={urgent} />
      <Group title="По плану на сегодня" notices={notices.filter((one) => !urgent.includes(one))} />
    </>
  );
}
