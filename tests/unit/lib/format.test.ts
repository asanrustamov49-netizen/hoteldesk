import { expect, test } from "vitest";
import { formatToday } from "@/lib/format/date";
import { formatPhone, maskPhone, normalizePhone } from "@/lib/format/phone";

test("телефон приводится к одному виду", () => {
  for (const value of ["0555 12-34-56", "996555123456", "+996 (555) 123456", "(555)-12-34-56"]) {
    expect(normalizePhone(value)).toBe("+996555123456");
  }
  expect(normalizePhone("+7 701 123 45 67")).toBe("+77011234567");
  expect(normalizePhone("12345")).toBeNull();
  expect(normalizePhone("")).toBeNull();
});

test("телефон сам расставляет скобки и чёрточки", () => {
  const typed = [..."202020220"].reduce<string[]>(
    (all, digit) => [...all, maskPhone((all.at(-1) ?? "") + digit)],
    [],
  );
  expect(typed).toEqual([
    "(2", "(20", "(202", "(202)-0", "(202)-02", "(202)-02-0", "(202)-02-02",
    "(202)-02-02-2", "(202)-02-02-20",
  ]);
  for (const value of ["0555123456", "+996 555 123456", "996555123456", "5551234567"]) {
    expect(maskPhone(value)).toBe("(555)-12-34-56");
  }
  expect(maskPhone("(202)-")).toBe("(202");
  expect(maskPhone("+7 701 123")).toBe("+7 701 123");
  expect(formatPhone("+996000000101")).toBe("+996 (000)-00-01-01");
  expect(normalizePhone(maskPhone("+996000000101"))).toBe("+996000000101");
});

test("после полуночи в Бишкеке уже новый день", () => {
  expect(formatToday(new Date("2026-12-25T17:59:00Z"))).toContain("25 декабря");
  expect(formatToday(new Date("2026-12-25T18:01:00Z"))).toContain("26 декабря");
});
