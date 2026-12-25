import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { HotelSwitch } from "@/modules/auth/components/hotel-switch";
import { requireUser } from "@/modules/auth/server/current-user";
import { getNoticeKey, listNotices, pickUrgent } from "../server/notices";
import { NoticeBell } from "./notice-bell";
import { NoticeList } from "./notice-list";
import { QuickSearch } from "./quick-search";

/** Всегда вверху экрана: поиск, уведомления и новая бронь. */
export async function DeskHeader() {
  const user = await requireUser();
  const notices = await listNotices(user.hotel.id);

  return (
    <header className="desk-header sticky top-0 z-20 flex min-h-16 items-center gap-2 border-b border-border bg-surface px-4 py-2 lg:gap-3 lg:px-8 print:hidden">
      <Link href="/today" aria-label="HotelDesk, сегодня" className="lg:hidden">
        <Logo compact />
      </Link>
      <HotelSwitch user={user} className="flex-1 lg:hidden" />
      <div className="lg:flex-1">
        <QuickSearch role={user.role} />
      </div>
      <NoticeBell
        count={pickUrgent(notices).length}
        requests={notices.filter(({ kind }) => kind === "request").map(({ id }) => id)}
        hotelId={user.hotel.id}
        noticeKey={getNoticeKey(notices)}
      >
        <NoticeList notices={notices} />
      </NoticeBell>
      <Link href="/bookings/new" className={`${buttonClass()} max-lg:hidden`}>
        <Icon name="plus" />
        Новая бронь
      </Link>
    </header>
  );
}
