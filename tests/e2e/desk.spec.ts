import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import { hashPassword } from "../../src/lib/auth/password";

async function enter(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name }).click();
  await page.waitForURL("**/today");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** Next.js хранит покинутые страницы скрытыми, их текст не считается. */
const shown = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).filter({ visible: true });

async function checkPage(page: Page) {
  // Проверяется готовая страница, а не кадр посреди движения.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`),
    page.url(),
  ).toEqual([]);
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  expect(extra, `Лишняя ширина: ${page.url()}`).toBeLessThanOrEqual(0);
}

test("бронь, предоплата, заселение, услуга, доплата, выезд и уборка", async ({
  page,
}) => {
  await enter(page, "Я администратор");
  // Другая гостиница: параллельный тест занимает номера в «Арче».
  await page.getByRole("button", { name: "Толкун" }).click();
  await expect(page.getByRole("button", { name: "Толкун", pressed: true })).toBeVisible();
  await page.getByRole("link", { name: "Шахматка" }).first().click();
  await page.getByRole("link", { name: "Новая бронь", exact: true }).first().click();
  // Окно открывается поверх шахматки, адрес не меняется.
  await expect(page).toHaveURL(/board/);
  const window = page.getByRole("dialog", { name: "Новая бронь" });
  await window.getByRole("button", { name: /^Выезд/ }).click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(window.getByText("цена за 2 ночи")).toBeVisible();
  await checkPage(page);

  const room = window
    .locator("label", { has: page.getByRole("radio") })
    .filter({ hasNotText: /не убран|не выехал/ })
    .first();
  await room.click();
  const roomName = (await room.innerText()).split(",")[0].trim();
  await page.getByLabel("Имя гостя").fill("Проверкина Анна");
  await page.getByLabel("Телефон").fill("0555 010 203");
  await page.getByRole("button", { name: "Забронировать" }).click();
  await expect(page.getByRole("heading", { name: "Проверкина Анна" })).toBeVisible();

  const pay = page.getByRole("button", { name: "Принять оплату" });
  const dialog = page.getByRole("dialog");
  await pay.click();
  await dialog.getByLabel("Сумма, сом").fill("1000");
  await checkPage(page);
  await dialog.getByRole("button", { name: "Принять оплату" }).click();
  await expect(shown(page, "Оплата записана")).toBeVisible();
  await page.getByRole("button", { name: "Заселить" }).click();
  await expect(shown(page, "Живёт")).toBeVisible();

  await page.getByRole("button", { name: "Добавить услугу" }).click();
  await page.getByRole("button", { name: "Добавить в счёт" }).click();
  await expect(shown(page, "Услуга добавлена")).toBeVisible();
  await checkPage(page);

  // Сумма подставлена: весь остаток вместе с услугой.
  await pay.click();
  await dialog.getByRole("button", { name: "Принять оплату" }).click();
  await expect(shown(page, "Всё оплачено")).toBeVisible();
  await page.getByRole("button", { name: "Выселить" }).click();
  await dialog.getByRole("button", { name: "Выселить" }).click();
  await expect(shown(page, "Выехал")).toBeVisible();

  await page.getByRole("link", { name: "Карточка и все проживания" }).click();
  await expect(page.getByText("Проживаний: 1")).toBeVisible();

  await page.goto("/today");
  const dirty = page.getByRole("listitem").filter({ hasText: `Номер ${roomName}` });
  await dirty.getByRole("button", { name: "Убрано" }).click();
  await expect(dirty).toHaveCount(0);
});

test("продление, переселение и печать счёта", async ({ page }) => {
  await enter(page, "Я администратор");
  await page.goto("/bookings");
  await page.getByRole("link", { name: /Омуров Бакыт.*Живёт/ }).click();
  await page.getByRole("link", { name: "Продлить" }).click();
  await expect(page.getByRole("heading", { name: "Продлить: Омуров Бакыт" })).toBeVisible();
  await checkPage(page);
  await page.getByRole("button", { name: "Продлить" }).click();
  await expect(page.getByText(/^Номер 16, 8 ночей/).filter({ visible: true })).toBeVisible();

  await page.getByRole("link", { name: "Переселить" }).click();
  await expect(page.getByRole("heading", { name: "Переселить: Омуров Бакыт" })).toBeVisible();
  await checkPage(page);
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Переселить" }).click();
  // Прошедшие ночи остались за старым номером.
  await expect(page.getByText(/^Номер 16, 2 ночи/).filter({ visible: true })).toBeVisible();

  await page.getByRole("link", { name: "Печать счёта" }).click();
  await expect(page.getByText("Не фискальный документ")).toBeVisible();
  await checkPage(page);
});

const pages = [
  ["/today", "/requests", "/board", "/bookings", "/bookings/new", "/guests", "/rooms"],
  [
    "/services",
    "/more",
    "/admin/reports",
    "/admin/staff",
    "/admin/settings",
    "/admin/journal",
  ],
];

for (const [name, viewport] of [
  ["компьютере", { width: 1280, height: 800 }],
  ["телефоне", { width: 360, height: 740 }],
] as const) {
  for (const [index, part] of pages.entries()) {
    test(`страницы доступны и не шире экрана на ${name}, часть ${index + 1}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.getByRole("button", { name: /^Забронировать/ }).first()).toBeVisible();
      await checkPage(page);
      await page.goto("/login");
      await checkPage(page);
      await enter(page, "Я администратор");
      for (const path of part) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await checkPage(page);
      }
    });
  }
}

test("поиск открывает бронь с любой страницы, начатая форма не теряется", async ({ page }) => {
  await enter(page, "Я администратор");
  await page.goto("/admin/settings");
  await page.getByRole("button", { name: /^Уведомления/ }).click();
  await expect(page.getByRole("dialog", { name: "Уведомления" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Найти гостя/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("выручка");
  await expect(dialog.getByRole("link", { name: "Отчёты" })).toBeVisible();
  await dialog.getByRole("searchbox").fill("Омуров");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Омуров Бакыт" })).toBeVisible();
  await expect(dialog).toHaveCount(0);

  await page.getByRole("link", { name: "Услуги" }).click();
  await page.getByRole("button", { name: "Новая услуга" }).click();
  await dialog.getByLabel("Название").fill("Баня");
  await page.mouse.click(5, 5);
  await expect(dialog.getByLabel("Название")).toHaveValue("Баня");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("ресепшен не видит управление, гость с улицы — ничего", async ({ page }) => {
  expect((await page.request.get("/api/notices")).status()).toBe(401);
  await page.goto("/today");
  await expect(page).toHaveURL(/login/);
  await enter(page, "Я на ресепшене");
  await expect(page.getByRole("link", { name: "Отчёты" })).toHaveCount(0);
  for (const section of ["reports", "staff", "settings", "journal"]) {
    await page.goto(`/admin/${section}`);
    await page.waitForURL("**/today");
  }
});

test("администратор создаёт сотрудника, и тот входит с показанным паролем", async ({
  page,
  browser,
}) => {
  const phone = () => `+996700${Math.random().toFixed(6).slice(2)}`;
  const [adminPhone, staffPhone] = [phone(), phone()];
  const db = new Client(process.env.DATABASE_URL_UNPOOLED);
  await db.connect();
  await db.query(
    `WITH u AS (INSERT INTO users (name, phone, password_hash) VALUES ('Админ', $1, $2) RETURNING id)
     INSERT INTO hotel_members SELECT u.id, h.id, 'admin' FROM u, hotels h WHERE h.slug = 'archa'`,
    [adminPhone, await hashPassword("e2e-only-password")],
  );
  await db.end();

  const signIn = async (target: Page, login: string, password: string) => {
    await target.goto("/login");
    await target.getByLabel("Телефон").fill(login);
    await target.getByLabel("Пароль").fill(password);
    await target.getByRole("button", { name: "Войти", exact: true }).click();
    await target.waitForURL("**/today");
  };
  await signIn(page, adminPhone, "e2e-only-password");
  await page.goto("/admin/staff");
  await page.getByRole("button", { name: "Новый сотрудник", exact: true }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Имя").fill("Новый Сотрудник");
  await form.getByLabel("Телефон").fill(staffPhone);
  await form.getByLabel("Арча").selectOption("reception");
  await form.getByRole("button", { name: "Добавить сотрудника" }).click();
  await expect(form.getByRole("status")).toContainText("Пароль:");
  await expect(page.getByText("Новый Сотрудник").first()).toBeVisible();
  await checkPage(page);
  const text = await form.getByRole("status").innerText();
  const password = text.match(/Пароль: (\S+)\./)![1];

  const other = await (await browser.newContext()).newPage();
  await signIn(other, staffPhone, password);
  await expect(other.getByRole("button", { name: "Арча" })).toBeVisible();
});
