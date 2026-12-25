import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { Icon } from "@/components/ui/icon";
import { getPalette } from "@/config/palettes";
import { logout } from "../actions";
import { roleNames } from "../roles";
import { requireUser } from "../server/current-user";
import { SideNav, TabBar } from "./desk-nav";
import { HotelSwitch } from "./hotel-switch";

/** Разделы: слева на компьютере, внизу экрана на телефоне. */
export async function DeskSidebar({
  countRequests,
}: {
  countRequests: (hotelId: string) => Promise<number>;
}) {
  const user = await requireUser();
  const requests = await countRequests(user.hotel.id);

  return (
    <>
      <div
        data-hotel={getPalette(user.hotel.slug)}
        className="sticky top-0 hidden h-dvh flex-col gap-3 overflow-y-auto border-r border-border bg-surface px-4 py-3 lg:flex print:hidden"
      >
        <Link href="/today" aria-label="HotelDesk, сегодня" className="px-2">
          <Logo />
        </Link>
        <HotelSwitch user={user} />
        <SideNav role={user.role} requests={requests} />
        <form
          action={logout}
          className="mt-auto flex items-center gap-2 border-t border-border pt-2"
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
      </div>
      <TabBar requests={requests} />
    </>
  );
}
