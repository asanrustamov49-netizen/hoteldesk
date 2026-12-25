import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { LiveSearch } from "@/components/shared/live-search";
import { Pager } from "@/components/shared/pager";
import { Button, buttonClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { requireUser } from "@/modules/auth/server/current-user";
import { findBookings } from "@/modules/bookings/actions";
import { BookingList } from "@/modules/bookings/components/booking-list";
import { listSchema } from "@/modules/bookings/schemas";
import { listBookings } from "@/modules/bookings/server/bookings";
import { statusNames } from "@/modules/bookings/statuses";

export const metadata: Metadata = { title: "Брони" };

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const { hotel } = await requireUser();
  const { status, date, page } = listSchema.parse(await searchParams);
  const { bookings, hasMore } = await listBookings(hotel.id, { status, date, page });

  const hrefOf = (next: number) =>
    `/bookings?${new URLSearchParams({
      ...(status && { status }),
      ...(date && { date }),
      page: String(next),
    })}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Брони</h1>
        <Link href="/bookings/new" className={buttonClass()}>
          Новая бронь
        </Link>
      </div>
      <LiveSearch label="Найти по имени, телефону или номеру брони" search={findBookings} />
      <Form action="/bookings" className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1.5 font-medium">
          Статус
          <select name="status" defaultValue={status ?? ""} className="field font-normal">
            <option value="">Все</option>
            {Object.entries(statusNames).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <TextField label="На дату" name="date" type="date" defaultValue={date ?? ""} />
        <Button look="outline">Показать</Button>
        {(status || date) && (
          <Link href="/bookings" className="inline-flex min-h-12 items-center underline">
            Сбросить
          </Link>
        )}
      </Form>
      {bookings.length > 0 ? (
        <BookingList bookings={bookings} />
      ) : (
        <p className="text-muted">
          {status || date ? "По этим условиям броней нет." : "Броней пока нет."}
        </p>
      )}
      <Pager page={page} hasMore={hasMore} hrefOf={hrefOf} />
    </div>
  );
}
