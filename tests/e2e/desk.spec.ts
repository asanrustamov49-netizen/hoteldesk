import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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
  await page.getByRole("link", { name: "Шахматка" }).first().click();
  await page.getByRole("link", { name: "Новая бронь", exact: true }).click();

  const room = page
    .locator("label", { has: page.getByRole("radio") })
    .filter({ hasNotText: /не убран|не выехал/ })
    .first();
  await room.click();
  const roomName = (await room.innerText()).split(",")[0].trim();
  await page.getByLabel("Имя гостя").fill("Проверкина Анна");
  await page.getByLabel("Телефон").fill("0555 010 203");
  await page.getByRole("button", { name: "Забронировать" }).click();
  await expect(page.getByRole("heading", { name: "Проверкина Анна" })).toBeVisible();

  await page.getByLabel("Сумма, сом").first().fill("1000");
  await page.getByRole("button", { name: "Принять оплату" }).click();
  await expect(shown(page, "Оплата записана")).toBeVisible();
  await page.getByRole("button", { name: "Заселить" }).click();
  await expect(shown(page, "Живёт")).toBeVisible();

  await page.getByText("Добавить услугу").click();
  await page.getByRole("button", { name: "Добавить в счёт" }).click();
  await expect(shown(page, "Услуга добавлена")).toBeVisible();
  await checkPage(page);

  // Сумма подставлена: весь остаток вместе с услугой.
  await page.getByRole("button", { name: "Принять оплату" }).click();
  await expect(shown(page, "Всё оплачено")).toBeVisible();
  await page.getByText("Выселить", { exact: true }).first().click();
  await page.getByRole("button", { name: "Выселить" }).click();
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

  await page.getByRole("link", { name: "Печать" }).click();
  await expect(page.getByText("Не фискальный документ")).toBeVisible();
  await checkPage(page);
});

const pages = [
  ["/today", "/board", "/bookings", "/bookings/new", "/guests", "/rooms"],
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

test("ресепшен не видит управление, гость с улицы — ничего", async ({ page }) => {
  await page.goto("/today");
  await expect(page).toHaveURL(/login/);
  await enter(page, "Я на ресепшене");
  await expect(page.getByRole("link", { name: "Управление" })).toHaveCount(0);
  await page.goto("/admin/reports");
  await expect(page.getByRole("heading", { name: "Отчёты" })).toHaveCount(0);
});
