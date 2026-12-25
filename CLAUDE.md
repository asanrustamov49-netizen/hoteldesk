# HotelDesk
CRM для двух гостиниц, портфолио. Next.js App Router, `pg`, SQL без ORM, Neon, Tailwind 4.

## Что читать
Не читай всё подряд: `plan.md` — где остановились; из `ТЗ_HotelDesk.md` и `ARCHITECTURE.md` — только разделы по задаче. Образцы кода — `../agromarket`, `../homedecor`.

## Правила
- Бизнес-логика в `src/modules/<модуль>/`: `actions.ts`, `schemas.ts`, `components/`, `server/`. Страницы её только собирают.
- Каждое действие и чтение начинается с `requireUser()` или `requireAdmin()`. `hotelId` берётся только оттуда и стоит в каждом запросе.
- Связанные изменения — в `withTransaction()`, там же запись в журнал. Деньги — `NUMERIC`, даты — строки `YYYY-MM-DD`.
- Чтение сессии и базы — внутри `<Suspense>` (включён `cacheComponents`).
- Применённые миграции не переписывать. Секреты не выводить.
- Тексты интерфейса и комментарии на русском. Платных сервисов нет.
- После `npm install` на Windows из `package-lock.json` пропадают записи `@emnapi` и `npm ci` на GitHub падает. Пересоздать файл: в пустой папке с `package.json` выполнить `npx npm@10 install --package-lock-only`.
- Коммиты и внешние сервисы — с согласия владельца, без упоминаний ИИ.

## Проверки
`npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration` можно запускать одновременно; `npm run build` — после `typecheck`. `npm run test:e2e` — после `build` и не вместе с `test:integration`: база общая.
