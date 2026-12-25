import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-3 px-4 py-12">
      <h1 className="text-3xl font-semibold">Страница не найдена</h1>
      <p className="text-muted">
        Возможно, ссылка устарела или в адресе есть ошибка.
      </p>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Вернуться на главную
        </Link>
      </p>
    </main>
  );
}
