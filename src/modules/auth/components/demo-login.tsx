import { connection } from "next/server";
import { isDemoEnabled } from "@/lib/env/server";
import { DemoButtons } from "./demo-buttons";

export async function DemoLogin() {
  // Настройка читается при запросе, а не запоминается при сборке.
  await connection();
  if (!isDemoEnabled()) return null;

  return (
    <section aria-labelledby="demo-title" className="flex flex-col gap-3">
      <div>
        <h2 id="demo-title" className="font-semibold">
          Посмотреть без пароля
        </h2>
        <p className="text-sm text-muted">
          Гостиницы вымышлены. Не вводите данные настоящих людей.
        </p>
      </div>
      <DemoButtons />
    </section>
  );
}
