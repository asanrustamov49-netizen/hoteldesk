import { statusNames, type BookingStatus } from "../statuses";

const looks: Record<BookingStatus, string> = {
  booked: "bg-cherry text-white",
  checked_in: "bg-brass text-foreground",
  checked_out: "bg-[#dcd6d9] text-foreground",
  cancelled: "text-muted ring-1 ring-inset ring-border-strong",
  no_show: "text-danger ring-1 ring-inset ring-danger",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${looks[status]}`}>
      {statusNames[status]}
    </span>
  );
}
