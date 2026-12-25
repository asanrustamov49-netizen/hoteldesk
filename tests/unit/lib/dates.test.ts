import { expect, test } from "vitest";
import { addDays, countNights, getToday, isDate } from "@/lib/dates";
import { nextStatus } from "@/modules/bookings/statuses";

test("сегодня считается по Бишкеку", () => {
  expect(getToday(new Date("2026-12-31T17:59:00Z"))).toBe("2026-12-31");
  expect(getToday(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01");
});

test("дни и ночи считаются через границы месяца и года", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(countNights("2028-02-28", "2028-03-01")).toBe(2);
  expect(isDate("2026-02-31")).toBe(false);
  expect(isDate("25.12.2026")).toBe(false);
  expect(isDate("2026-12-25")).toBe(true);
});

test("статус меняется только разрешённым действием", () => {
  expect(nextStatus("booked", "checkIn")).toBe("checked_in");
  expect(nextStatus("checked_in", "cancel")).toBeNull();
  expect(nextStatus("checked_out", "checkIn")).toBeNull();
});
