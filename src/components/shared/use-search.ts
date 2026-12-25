"use client";

import { useRef, useState } from "react";

const PAUSE = 300;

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
    if (text.length < 2) {
      setFound(null);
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
