"use client";

import { useEffect, useRef } from "react";

/** Ключ повтора: двойное нажатие не создаст вторую запись. */
export function RequestKey() {
  const input = useRef<HTMLInputElement>(null);

  // Новый при каждом открытии формы, а не один на все записи.
  useEffect(() => {
    input.current!.value = crypto.randomUUID();
  }, []);

  return <input ref={input} type="hidden" name="key" />;
}
