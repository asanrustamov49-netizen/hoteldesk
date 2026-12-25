import Link from "next/link";
import { formatMoney } from "@/lib/format/money";
import { formatDay, formatNights } from "@/lib/format/stay";
import type { BookingLine } from "../server/bookings";
import { StatusBadge } from "./status-badge";

export function BookingList({ bookings }: { bookings: BookingLine[] }) {
  return (
    <ul className="panel divide-y divide-border py-1">
      {bookings.map((line) => (
        <li key={line.id}>
          <Link
            href={`/bookings/${line.id}`}
            className="grid grid-cols-[3rem_1fr_auto] items-center gap-x-4 py-3 hover:text-cherry"
          >
            <span className="flex h-11 items-center justify-center overflow-hidden rounded-control bg-canvas font-bold text-foreground">
              {line.room}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{line.guestName}</span>
              <span className="block text-sm text-muted">
                {formatDay(line.from)} – {formatDay(line.to)},{" "}
                {formatNights(line.from, line.to)}
              </span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <StatusBadge status={line.status} />
              <span className="text-sm tabular-nums text-muted">
                {formatMoney(line.total)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
