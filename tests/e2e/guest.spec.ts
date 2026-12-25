import { expect, test } from "@playwright/test";

test("гость без входа отправляет заявку, администратор подтверждает её", async ({
  page,
  browser,
}) => {
  const desk = await (await browser.newContext()).newPage();
  await desk.goto("/");
  await desk.getByRole("button", { name: "Я администратор" }).click();
  await desk.waitForURL("**/today");
  await desk.getByRole("button", { name: "Толкун" }).click();
  await expect(desk.getByRole("button", { name: "Толкун", pressed: true })).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: /Толкун/ }).click();
  await expect(page.getByRole("heading", { name: "Номера гостиницы «Толкун»" })).toBeVisible();
  await page.getByRole("button", { name: /^Забронировать/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Ваше имя").fill("Гостева Вера");
  await dialog.getByLabel("Телефон").fill("123");
  await dialog.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Введите номер");
  await expect(dialog.getByLabel("Ваше имя")).toHaveValue("Гостева Вера");
  await dialog.getByLabel("Телефон").fill("");
  await dialog.getByLabel("Телефон").pressSequentially("555040506");
  await expect(dialog.getByLabel("Телефон")).toHaveValue("(555)-04-05-06");
  await dialog.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(dialog.getByRole("heading", { name: /^Заявка \d+ отправлена$/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Готово" }).click();
  await expect(dialog).toHaveCount(0);

  // Открытая страница ресепшена узнаёт о заявке сама, без перезагрузки.
  await desk.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await desk.getByRole("link", { name: "Новая заявка с сайта. Ответить" }).click();
  const request = desk.getByRole("listitem").filter({ hasText: "Гостева Вера" });
  await request.getByRole("button", { name: "Подтвердить" }).click();
  await desk.waitForURL("**/bookings/*");
  await expect(desk.getByRole("heading", { name: "Гостева Вера" })).toBeVisible();

  await desk.goto("/requests");
  await expect(desk.getByRole("heading", { name: "Заявки с сайта" })).toBeVisible();
  await expect(request).toHaveCount(0);
  await desk.getByRole("button", { name: "Отклонить: Асанова Бегимай" }).click();
  await desk.getByRole("dialog").getByLabel("Причина").fill("Нет мест");
  await desk.getByRole("dialog").getByRole("button", { name: "Отклонить заявку" }).click();
  await expect(desk.getByText("Новых заявок нет.")).toBeVisible();
});

test("меню гостя плавно прокручивает к разделу и отмечает его", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /^Забронировать/ }).first()).toBeVisible();
  const link = page.getByRole("link", { name: "Номера и цены" });
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "location");
  await expect(page.getByRole("heading", { name: /^Номера гостиницы/ })).toBeInViewport();
});
