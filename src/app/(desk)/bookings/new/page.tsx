import type { Metadata } from "next";
import { PageHead } from "@/components/ui/page-head";
import { requireUser } from "@/modules/auth/server/current-user";
import { BookingForm } from "@/modules/bookings/components/booking-form";
import { readBookingStart } from "@/modules/bookings/server/start";

export const metadata: Metadata = { title: "Новая бронь" };

/** Та же форма, что в окне: для прямой ссылки и новой вкладки. */
export default async function NewBookingPage({
  searchParams,
}: PageProps<"/bookings/new">) {
  const { hotel } = await requireUser();
  const start = await readBookingStart(hotel.id, await searchParams);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHead title="Новая бронь" hint="Цена посчитается сама. Гость появится в базе вместе с бронью." />
      <div className="panel">
        <BookingForm initial={start} />
      </div>
    </div>
  );
}
