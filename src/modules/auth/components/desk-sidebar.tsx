import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ModalButton } from "@/components/ui/modal-button";
import { logout, switchHotel } from "../actions";
import { roleNames } from "../roles";
import { requireUser } from "../server/current-user";
import { SideNav, TabBar } from "./desk-nav";

/** Слева на компьютере, полосой сверху и меню снизу на телефоне. */
export async function DeskSidebar({
  search,
  countRequests,
}: {
  search: ReactNode;
  countRequests: (hotelId: string) => Promise<number>;
}) {
  const user = await requireUser();
  const requests = await countRequests(user.hotel.id);

  return (
    <>
      <header className="flex items-center gap-x-3 gap-y-2 border-b border-border bg-surface px-4 py-2 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-4 lg:py-3 print:hidden">
        <Link href="/today" aria-label="HotelDesk, сегодня" className="lg:px-2">
          <Logo compact />
        </Link>
        <form
          action={switchHotel}
          aria-label="Гостиница"
          className="flex min-w-0 flex-1 rounded-xl bg-canvas p-1 lg:flex-none"
        >
          {user.hotels.map((hotel) => (
            <button
              key={hotel.id}
              name="hotelId"
              value={hotel.id}
              aria-pressed={hotel.id === user.hotel.id}
              className="min-h-11 min-w-0 flex-1 truncate rounded-lg px-2 font-semibold text-muted hover:text-foreground aria-pressed:bg-surface aria-pressed:text-cherry aria-pressed:shadow-sm"
            >
              {hotel.name}
            </button>
          ))}
        </form>
        <div className="flex gap-2 lg:flex-col">
          <Link href="/bookings/new" className={`${buttonClass()} max-lg:hidden`}>
            <Icon name="plus" />
            Новая бронь
          </Link>
          <ModalButton
            label="Найти"
            icon="search"
            title="Найти гостя или бронь"
            className="max-sm:px-3 max-sm:text-[0px]"
          >
            {search}
          </ModalButton>
        </div>
        <div className="max-lg:hidden">
          <SideNav role={user.role} requests={requests} />
        </div>
        <form
          action={logout}
          className="mt-auto flex items-center gap-2 border-t border-border pt-2 max-lg:hidden"
        >
          <p className="min-w-0 flex-1 px-2 text-sm leading-tight">
            <span className="block truncate font-semibold">{user.name}</span>
            <span className="text-muted">{roleNames[user.role]}</span>
          </p>
          <button className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium hover:bg-tint">
            <Icon name="exit" />
            Выйти
          </button>
        </form>
      </header>
      <TabBar requests={requests} />
    </>
  );
}
