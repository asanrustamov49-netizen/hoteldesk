"use client";

import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Modal } from "@/components/ui/modal";
import { startBooking } from "../actions";
import type { BookingStart } from "../server/start";
import { BookingForm } from "./booking-form";

type Asked = { path: string; params: Record<string, string> };

function LoadedForm({ params }: { params: Asked["params"] }) {
  const [start, setStart] = useState<BookingStart | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    startBooking(params).then(
      (found) => isCurrent && setStart(found),
      () => isCurrent && setFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, [params]);

  if (start) return <BookingForm initial={start} />;
  return (
    <p role="status" className={`min-h-96 ${failed ? "text-danger" : "animate-pulse text-muted"}`}>
      {failed
        ? "Не удалось загрузить номера. Закройте окно и попробуйте ещё раз."
        : "Ищем свободные номера…"}
    </p>
  );
}

function AskedWindow({ asked, onClose }: { asked: Asked; onClose: () => void }) {
  const path = usePathname();
  const isHere = path === asked.path;

  // Бронь создана и открыта её страница — окно закрывается.
  useEffect(() => {
    if (!isHere) onClose();
  }, [isHere, onClose]);

  if (!isHere) return null;
  return (
    <Modal
      wide
      title="Новая бронь"
      hint="Цена посчитается сама. Гость появится в базе вместе с бронью."
      onClose={onClose}
    >
      <LoadedForm params={asked.params} />
    </Modal>
  );
}

/**
 * Любая ссылка на новую бронь открывает окно поверх текущей страницы.
 * В новой вкладке та же ссылка ведёт на отдельную страницу с той же формой.
 */
export function BookingWindow({ children }: { children: ReactNode }) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const close = useCallback(() => setAsked(null), []);

  function catchLink(event: MouseEvent) {
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      'a[href^="/bookings/new"]',
    );
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const params = Object.fromEntries(new URL(link.href).searchParams);
    setAsked({ path: location.pathname, params });
  }

  return (
    <div
      onClickCapture={catchLink}
      className="desk flex-1 lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] print:block"
    >
      {children}
      {asked && (
        <Suspense>
          <AskedWindow asked={asked} onClose={close} />
        </Suspense>
      )}
    </div>
  );
}
