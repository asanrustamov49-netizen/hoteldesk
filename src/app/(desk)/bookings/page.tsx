import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { LiveSearch } from "@/components/shared/live-search";
import { Pager } from "@/components/shared/pager";
import { buttonClass } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Icon } from "@/components/ui/icon";
import { PageHead } from "@/components/ui/page-head";
import { SelectField } from "@/components/ui/select-field";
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
      <PageHead title="Брони" hint="Все брони гостиницы. Нажмите на строку, чтобы открыть счёт и заселение.">
        <Link href="/bookings/new" className={`${buttonClass()} lg:hidden`}>
          <Icon name="plus" />
          Новая бронь
        </Link>
      </PageHead>
      <LiveSearch label="Найти по имени, телефону или номеру брони" search={findBookings} />
      <Form key={`${status}${date}`} action="/bookings" className="flex flex-wrap items-end gap-4">
        <div className="w-44">
          <SelectField
            label="Статус"
            name="status"
            defaultValue={status ?? ""}
            options={[["", "Все"], ...Object.entries(statusNames)]}
            auto
          />
        </div>
        <div className="w-48">
          <DateField label="На дату" name="date" defaultValue={date ?? ""} empty="Любая дата" auto />
        </div>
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
