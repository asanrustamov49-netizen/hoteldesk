"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

const MINUTE = 60_000;

/** Раз в минуту спрашивает о новом и обновляет страницу, только если оно есть. */
function useFreshNotices(noticeKey: string) {
  const router = useRouter();

  useEffect(() => {
    async function check() {
      if (document.hidden) return;
      const response = await fetch("/api/notices").catch(() => null);
      if (!response?.ok) return;
      const { key } = (await response.json()) as { key: string };
      if (key !== noticeKey) router.refresh();
    }
    const timer = setInterval(check, MINUTE);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [noticeKey, router]);
}

export function NoticeBell({
  count,
  requests,
  hotelId,
  noticeKey,
  children,
}: {
  count: number;
  /** Заявки, которые уже есть: о следующей появится сообщение. */
  requests: string[];
  hotelId: string;
  noticeKey: string;
  children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [known, setKnown] = useState({ hotelId, requests });
  const [fresh, setFresh] = useState(0);
  useFreshNotices(noticeKey);

  if (known.requests.join() !== requests.join() || known.hotelId !== hotelId) {
    const isSameHotel = known.hotelId === hotelId;
    const isNew = requests.some((id) => !known.requests.includes(id));
    setKnown({ hotelId, requests });
    setFresh(isSameHotel && isNew ? fresh + 1 : 0);
  }

  return (
    <>
      <button
        type="button"
        popoverTarget="notices"
        aria-label={count ? `Уведомления: ${count}` : "Уведомления"}
        className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-canvas hover:bg-tint"
      >
        <Icon name="bell" className="size-6 text-cherry" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-brass px-1 text-xs font-bold text-foreground ring-2 ring-surface">
            {count}
          </span>
        )}
      </button>
      <div
        ref={list}
        id="notices"
        popover="auto"
        role="dialog"
        aria-label="Уведомления"
        onClick={(event) => {
          if ((event.target as Element).closest("a")) list.current!.hidePopover();
        }}
        className="popup notices"
      >
        {children}
      </div>
      <div role="status" className="absolute">
        {fresh > 0 && (
          <Link
            key={fresh}
            href="/requests"
            onClick={() => setFresh(0)}
            onAnimationEnd={() => setFresh(0)}
            className="toast"
          >
            Новая заявка с сайта. Ответить
          </Link>
        )}
      </div>
    </>
  );
}
