"use client";

import { createContext, useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icon";

/** Закрывает окно, в котором открыта форма, и показывает ответ. */
export const CloseWindow = createContext<((done?: string) => void) | null>(null);

type ModalProps = {
  title: string;
  hint?: string;
  wide?: boolean;
  onClose: (done?: string) => void;
  children: ReactNode;
};

/** Открыто, пока отрисовано. Фокус и Esc ведёт сам `<dialog>`. */
export function Modal({ title, hint, wide, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const isTouched = useRef(false);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={`window ${wide ? "sm:w-[min(100%-2rem,48rem)]" : ""}`}
      onInput={() => {
        isTouched.current = true;
      }}
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
      // Случайное нажатие мимо окна не стирает начатую форму.
      onMouseDown={(event) => {
        if (event.target === dialog.current && !isTouched.current) onClose();
      }}
    >
      <div className="flex flex-col gap-5">
        <header className="pr-12">
          <h2 className="text-2xl font-bold">{title}</h2>
          {hint && <p className="mt-1 text-muted">{hint}</p>}
        </header>
        <CloseWindow value={onClose}>{children}</CloseWindow>
      </div>
      <button
        type="button"
        aria-label="Закрыть"
        onClick={() => onClose()}
        className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-canvas hover:bg-tint"
      >
        <Icon name="close" />
      </button>
    </dialog>
  );
}
