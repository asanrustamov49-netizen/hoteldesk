"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { buttonClass, type ButtonLook } from "./button";
import { Icon, type IconName } from "./icon";
import { Modal } from "./modal";

/** Кнопка и окно, которое она открывает. Содержимое появляется при открытии. */
export function ModalButton({
  label,
  title = label,
  hint,
  icon,
  look = "outline",
  className = "",
  ariaLabel,
  children,
}: {
  label: string;
  title?: string;
  hint?: string;
  icon?: IconName;
  look?: ButtonLook;
  className?: string;
  /** Когда на странице несколько одинаковых кнопок. */
  ariaLabel?: string;
  children: ReactNode;
}) {
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [done, setDone] = useState<{ text: string; id: number } | null>(null);
  // Перешли на другую страницу — окно больше не нужно.
  if (openAt && openAt !== path) setOpenAt(null);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        onClick={() => {
          setDone(null);
          setOpenAt(path);
        }}
        className={`${buttonClass(look)} ${className}`}
      >
        {icon && <Icon name={icon} />}
        {label}
      </button>
      {openAt === path && (
        <Modal
          title={title}
          hint={hint}
          onClose={(text) => {
            setOpenAt(null);
            if (text) setDone({ text, id: Date.now() });
          }}
        >
          {children}
        </Modal>
      )}
      {done && (
        <p key={done.id} role="status" className="toast">
          {done.text}
        </p>
      )}
    </>
  );
}
