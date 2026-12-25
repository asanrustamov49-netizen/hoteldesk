import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:3100";

/** Собранный сайт на тестовой базе: сначала `npm run build`. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  // До удалённой базы каждый запрос идёт до 350 мс.
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome",
    baseURL: url,
    locale: "ru-RU",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run start -- --port 3100",
    url,
    env: { DEMO_LOGIN: "true" },
  },
});
