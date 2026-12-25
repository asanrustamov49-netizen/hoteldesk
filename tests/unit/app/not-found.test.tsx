import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import NotFound from "@/app/not-found";

test("страница 404 объясняет ошибку и ведёт на главную", () => {
  const html = renderToStaticMarkup(<NotFound />);

  expect(html).toContain("Страница не найдена");
  expect(html).toContain('href="/"');
});
