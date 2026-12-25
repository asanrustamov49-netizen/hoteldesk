import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { logout, switchHotel } from "../actions";
import { roleNames } from "../roles";
import { requireUser } from "../server/current-user";
import { DeskNav } from "./desk-nav";

const link =
  "inline-flex min-h-11 items-center rounded-control px-3 font-medium hover:bg-tint";

export async function DeskHeader() {
  const user = await requireUser();

  return (
    <header className="print:hidden border-b border-border bg-surface">
      <div className="page-width flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
        <Link href="/today" aria-label="HotelDesk, сегодня">
          <Logo compact />
        </Link>
        <form
          action={switchHotel}
          aria-label="Гостиница"
          className="flex max-w-full overflow-x-auto rounded-control bg-canvas p-1"
        >
          {user.hotels.map((hotel) => (
            <button
              key={hotel.id}
              name="hotelId"
              value={hotel.id}
              aria-pressed={hotel.id === user.hotel.id}
              className="min-h-11 shrink-0 rounded-control px-4 font-medium text-muted aria-pressed:bg-cherry aria-pressed:text-white"
            >
              {hotel.name}
            </button>
          ))}
        </form>
        <DeskNav isAdmin={user.role === "admin"} />
        <div className="ml-auto flex items-center gap-3">
          <p className="text-right text-sm leading-tight max-md:hidden">
            <span className="block font-medium">{user.name}</span>
            <span className="text-muted">{roleNames[user.role]}</span>
          </p>
          <form action={logout}>
            <button className={link}>Выйти</button>
          </form>
        </div>
      </div>
    </header>
  );
}
