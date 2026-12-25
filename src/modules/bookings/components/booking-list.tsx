import Link from "next/link";
import type { ReactNode } from "react";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights } from "@/lib/format/stay";
import type { BookingLine } from "../server/bookings";
import { StatusBadge } from "./status-badge";

export function BookingList({
  bookings,
  action,
}: {
  bookings: BookingLine[];
  /** Главное действие строки. */
  action?: (line: BookingLine) => ReactNode;
}) {
  return (
    <ul className="panel divide-y divide-border py-1">
      {bookings.map((line) => (
        <li key={line.id} className="-mx-5 flex flex-wrap items-center gap-x-4 px-5 hover:bg-canvas">
          <Link
            href={`/bookings/${line.id}`}
            className="grid min-w-64 flex-1 grid-cols-[3rem_1fr_auto] items-center gap-x-4 py-3 hover:text-cherry"
          >
            <span className="flex h-11 items-center justify-center overflow-hidden rounded-control bg-foreground font-bold text-white">
              {line.room}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{line.guestName}</span>
              <span className="block text-sm text-muted">
                {formatDay(line.from)} – {formatDay(line.to)},{" "}
                {formatNights(line.from, line.to)}
                {line.status !== "booked" && Number(line.balance) > 0 && (
                  <>
                    ,{" "}
                    <span className="font-semibold whitespace-nowrap text-danger">
                      долг {formatMoney(line.balance)}
                    </span>
                  </>
                )}
              </span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <StatusBadge status={line.status} />
              <span className="text-sm tabular-nums text-muted">
                {formatMoney(line.total)}
              </span>
            </span>
          </Link>
          {action && <div className="pb-3 sm:py-3">{action(line)}</div>}
        </li>
      ))}
    </ul>
  );
}
