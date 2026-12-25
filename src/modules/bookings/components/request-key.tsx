"use client";

import { useEffect, useRef } from "react";

/** Ключ повтора: двойное нажатие не создаст вторую бронь. */
export function RequestKey() {
  const input = useRef<HTMLInputElement>(null);

  // Новый при каждом открытии страницы, а не один на все брони.
  useEffect(() => {
    input.current!.value = crypto.randomUUID();
  }, []);

  return <input ref={input} type="hidden" name="key" />;
}
