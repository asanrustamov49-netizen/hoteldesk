import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveSearch } from "@/components/shared/live-search";
import { DeskSidebar } from "@/modules/auth/components/desk-sidebar";
import { findBookings } from "@/modules/bookings/actions";
import { BookingWindow } from "@/modules/bookings/components/booking-window";
import { countRequests } from "@/modules/requests/server/requests";

export const metadata: Metadata = { robots: { index: false } };

export default function DeskLayout({ children }: LayoutProps<"/">) {
  return (
    <BookingWindow>
      <Suspense
        fallback={
          <div className="h-16 border-b border-border bg-surface lg:h-dvh lg:border-r lg:border-b-0" />
        }
      >
        <DeskSidebar
          countRequests={countRequests}
          search={
            <LiveSearch label="Имя, телефон или номер брони" search={findBookings} />
          }
        />
      </Suspense>
      <main className="page-width min-w-0 pt-6 pb-28 lg:px-8 lg:pb-10">{children}</main>
    </BookingWindow>
  );
}
