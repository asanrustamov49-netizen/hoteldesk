import { statusNames, type BookingStatus } from "../statuses";

const looks: Record<BookingStatus, string> = {
  booked: "bg-tint text-cherry-deep",
  checked_in: "bg-brass text-foreground",
  checked_out: "bg-canvas text-muted",
  cancelled: "bg-canvas text-muted",
  no_show: "bg-canvas text-muted",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${looks[status]}`}>
      {statusNames[status]}
    </span>
  );
}
