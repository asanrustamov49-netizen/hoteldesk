"use client";

import {
  useContext,
  useEffect,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { CloseWindow } from "@/components/ui/modal";
import type { FormAction, FormResult } from "@/lib/form";

type ActionFormProps = {
  action: FormAction;
  submit: string;
  look?: "main" | "brass" | "outline";
  className?: string;
  children?: ReactNode;
};

/** После ошибки введённое остаётся, после успеха форма начинается заново, а окно закрывается. */
export function ActionForm({
  action,
  submit,
  look,
  className = "flex flex-col gap-4",
  children,
}: ActionFormProps) {
  const [result, setResult] = useState<FormResult>({});
  const closeWindow = useContext(CloseWindow);
  const [visit, setVisit] = useState(0);
  const [pending, startTransition] = useTransition();

  // Next.js хранит покинутые страницы вместе с полями. Без сброса в новой
  // брони остались бы данные прошлого гостя.
  useEffect(
    () => () => {
      setVisit((value) => value + 1);
      setResult({});
    },
    [],
  );

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const next = await action(form);
      // Сообщение появляется вместе с обновлённой страницей, а не раньше неё.
      startTransition(() => {
        if (closeWindow && !next.error && !next.keep) return closeWindow(next.done);
        setResult(next);
        if (!next.error) setVisit((value) => value + 1);
      });
    });
  }

  return (
    <form key={visit} onSubmit={send} className={className}>
      {children}
      <Button type="submit" look={look} disabled={pending} className={closeWindow ? "w-full" : "self-start"}>
        {pending ? "Сохраняем…" : submit}
      </Button>
      <p role="alert" className="text-danger empty:hidden">
        {result.error}
      </p>
      <p role="status" className="font-medium empty:hidden">
        {result.done}
      </p>
    </form>
  );
}
