import type { Metadata } from "next";
import { Suspense } from "react";
import { DeskSidebar } from "@/modules/auth/components/desk-sidebar";
import { BookingWindow } from "@/modules/bookings/components/booking-window";
import { DeskHeader } from "@/modules/desk/components/desk-header";
import { countRequests, listNotices } from "@/modules/desk/server/notices";

export const metadata: Metadata = { robots: { index: false } };

const readRequests = async (hotelId: string) => countRequests(await listNotices(hotelId));

export default function DeskLayout({ children }: LayoutProps<"/">) {
  return (
    <BookingWindow>
      <Suspense
        fallback={<div className="hidden h-dvh border-r border-border bg-surface lg:block" />}
      >
        <DeskSidebar countRequests={readRequests} />
      </Suspense>
      <div className="min-w-0">
        <Suspense
          fallback={<div className="sticky top-0 z-20 h-16 border-b border-border bg-surface" />}
        >
          <DeskHeader />
        </Suspense>
        <main className="page-width pt-6 pb-28 lg:px-8 lg:pb-10">{children}</main>
      </div>
    </BookingWindow>
  );
}
