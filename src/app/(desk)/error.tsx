"use client";

import { Button } from "@/components/ui/button";

export default function DeskError({ reset }: { reset: () => void }) {
  return (
    <section className="panel flex flex-col items-start gap-3">
      <h1 className="text-2xl font-bold">Не получилось загрузить страницу</h1>
      <p className="text-muted">Проверьте интернет и попробуйте ещё раз.</p>
      <Button onClick={reset}>Попробовать ещё раз</Button>
    </section>
  );
}
