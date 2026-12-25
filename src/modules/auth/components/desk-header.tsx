import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { logout, switchHotel } from "../actions";
import { roleNames } from "../roles";
import { requireUser } from "../server/current-user";

const link =
  "inline-flex min-h-11 items-center rounded-control px-3 font-medium hover:bg-tint";

export async function DeskHeader() {
  const user = await requireUser();

  return (
    <header className="border-b border-border bg-surface">
      <div className="page-width flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
        <Link href="/today" aria-label="HotelDesk, сегодня">
          <Logo />
        </Link>
        <form
          action={switchHotel}
          aria-label="Гостиница"
          className="flex rounded-control bg-canvas p-1"
        >
          {user.hotels.map((hotel) => (
            <button
              key={hotel.id}
              name="hotelId"
              value={hotel.id}
              aria-pressed={hotel.id === user.hotel.id}
              className="min-h-11 rounded-control px-4 font-medium text-muted aria-pressed:bg-cherry aria-pressed:text-white"
            >
              {hotel.name}
            </button>
          ))}
        </form>
        <nav aria-label="Разделы" className="flex">
          <Link href="/today" className={link}>
            Сегодня
          </Link>
          {user.role === "admin" && (
            <Link href="/admin/journal" className={link}>
              Журнал
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <p className="text-right text-sm leading-tight">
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
