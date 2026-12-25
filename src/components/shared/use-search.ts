"use client";

import { useRef, useState } from "react";

const PAUSE = 300;

/** Одной буквы мало, а одна цифра — уже номер комнаты. */
export const isTooShort = (text: string) => text.length < 2 && !/^\d$/.test(text);

/** Ищет после паузы в наборе. Опоздавший ответ на старый текст отбрасывается. */
export function useSearch<Item>(search: (text: string) => Promise<Item[]>) {
  const [found, setFound] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const turn = useRef(0);

  function run(value: string) {
    const text = value.trim();
    const current = ++turn.current;
    clearTimeout(timer.current);
    if (isTooShort(text)) {
      setFound(null);
      setFailed(false);
      setPending(false);
      return;
    }
    setPending(true);
    timer.current = setTimeout(async () => {
      const items = await search(text).catch(() => null);
      if (current !== turn.current) return;
      setPending(false);
      setFound(items);
      setFailed(items === null);
    }, PAUSE);
  }

  return { found, failed, pending, run };
}
