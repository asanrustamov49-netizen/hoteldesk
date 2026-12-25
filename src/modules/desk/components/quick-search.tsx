"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { isTooShort, useSearch } from "@/components/shared/use-search";
import { Icon, type IconName } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { sectionsFor } from "@/modules/auth/sections";
import type { Role } from "@/modules/auth/server/sessions";
import { findAnything } from "../actions";

type Row = { href: string; title: string; note?: string; icon: IconName };

const newBooking = {
  href: "/bookings/new",
  name: "Новая бронь",
  icon: "plus" as const,
  words: "забронировать создать добавить свободные",
};
const examples = ["номер 1", "завтрак", "оплата", "ремонт"];

function Rows({ name, rows, onPick }: { name: string; rows: Row[]; onPick: () => void }) {
  if (!rows.length) return null;
  return (
    <section>
      <h3 className="px-2 pb-1 text-sm font-semibold text-muted">{name}</h3>
      <ul>
        {rows.map(({ href, title, note, icon }) => (
          <li key={href + title}>
            <Link
              href={href}
              onClick={onPick}
              className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-tint focus-visible:bg-tint focus-visible:outline-none"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-cherry">
                <Icon name={icon} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate font-semibold">{title}</span>
                {note && <span className="block truncate text-sm text-muted">{note}</span>}
              </span>
              <Icon name="next" className="size-4 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SearchWindow({ role, onClose }: { role: Role; onClose: () => void }) {
  const [text, setText] = useState("");
  const { found, failed, pending, run } = useSearch(findAnything);
  const box = useRef<HTMLDivElement>(null);
  const wantsFirst = useRef(false);
  const query = text.trim().toLowerCase();

  const pages = [newBooking, ...sectionsFor(role).flatMap(({ links }) => links)]
    .filter(({ name, words }) => `${name} ${words}`.toLowerCase().includes(query))
    .map(({ href, name, icon }) => ({ href, icon, title: name }));
  const isShort = isTooShort(query);
  const isEmpty = !isShort && !pending && found?.length === 0 && pages.length === 0;

  // Enter нажали раньше, чем пришёл ответ: первая подсказка откроется сама.
  useEffect(() => {
    if (pending || !wantsFirst.current) return;
    wantsFirst.current = false;
    box.current!.querySelector("a")?.click();
  }, [pending]);

  function type(value: string) {
    wantsFirst.current = false;
    setText(value);
    run(value);
  }

  /** Стрелки ходят по подсказкам, Enter открывает первую. */
  function move(event: KeyboardEvent) {
    const links = [...box.current!.querySelectorAll<HTMLElement>("input, a")];
    const place = links.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Enter" && place === 0) {
      event.preventDefault();
      if (isShort) return;
      if (pending) wantsFirst.current = true;
      else links[1]?.click();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    links[(place + step + links.length) % links.length].focus();
  }

  return (
    <Modal title="Поиск" onClose={() => onClose()}>
      <div ref={box} onKeyDown={move} className="flex min-h-96 flex-col gap-4">
        <div className="field flex items-center gap-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cherry">
          <Icon name="search" className="size-5 text-cherry" />
          <input
            type="search"
            aria-label="Гость, телефон, бронь, номер или раздел"
            placeholder="Гость, бронь, номер, раздел"
            autoComplete="off"
            maxLength={100}
            value={text}
            onChange={(event) => type(event.target.value)}
            className="min-h-12 w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-muted"
          />
        </div>
        {isShort && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">Например:</span>
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  type(example);
                  box.current!.querySelector("input")!.focus();
                }}
                className="min-h-9 rounded-full bg-tint px-3.5 font-medium text-cherry-deep hover:bg-cherry hover:text-white"
              >
                {example}
              </button>
            ))}
          </div>
        )}
        {!isShort &&
          found?.map((group) => (
            <Rows
              key={group.name}
              name={group.name}
              rows={group.items.map((item) => ({ ...item, icon: group.icon }))}
              onPick={onClose}
            />
          ))}
        <Rows name={isShort ? "Быстрый переход" : "Разделы"} rows={pages} onPick={onClose} />
        <p role="status" className="px-2 text-muted empty:hidden">
          {!isShort && pending && "Ищем…"}
          {isEmpty && "Ничего не нашли. Проверьте фамилию или введите последние цифры телефона."}
          {failed && "Поиск не сработал. Попробуйте ещё раз."}
        </p>
      </div>
    </Modal>
  );
}

/** На компьютере — строка в шапке и Ctrl K, на телефоне — кнопка с лупой. */
export function QuickSearch({ role }: { role: Role }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function openByKey(event: globalThis.KeyboardEvent) {
      // event.code не зависит от раскладки: на русской это клавиша «л».
      if (!(event.ctrlKey || event.metaKey) || event.code !== "KeyK") return;
      event.preventDefault();
      if (!document.querySelector("dialog[open]")) setIsOpen(true);
    }
    document.addEventListener("keydown", openByKey);
    return () => document.removeEventListener("keydown", openByKey);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="flex min-h-11 items-center gap-3 rounded-xl bg-canvas text-left text-muted hover:bg-tint hover:text-foreground max-lg:size-11 max-lg:justify-center lg:w-full lg:max-w-xl lg:px-4"
      >
        <Icon name="search" className="size-5 text-cherry" />
        <span className="min-w-0 flex-1 truncate max-lg:sr-only">
          Найти гостя, бронь, номер или раздел
        </span>
        <kbd className="shrink-0 rounded-md border border-border bg-surface px-1.5 py-0.5 font-sans text-xs max-lg:hidden">
          Ctrl K
        </kbd>
      </button>
      {isOpen && <SearchWindow role={role} onClose={() => setIsOpen(false)} />}
    </>
  );
}
