import { expect, test } from "vitest";
import { formatToday } from "@/lib/format/date";
import { normalizePhone } from "@/lib/format/phone";

test("телефон приводится к одному виду", () => {
  for (const value of ["0555 12-34-56", "996555123456", "+996 (555) 123456"]) {
    expect(normalizePhone(value)).toBe("+996555123456");
  }
  expect(normalizePhone("+7 701 123 45 67")).toBe("+77011234567");
  expect(normalizePhone("12345")).toBeNull();
  expect(normalizePhone("")).toBeNull();
});

test("после полуночи в Бишкеке уже новый день", () => {
  expect(formatToday(new Date("2026-12-25T17:59:00Z"))).toContain("25 декабря");
  expect(formatToday(new Date("2026-12-25T18:01:00Z"))).toContain("26 декабря");
});
