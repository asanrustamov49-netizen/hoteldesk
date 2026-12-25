import { expect, test } from "vitest";
import { earliestEnd, findCurrent, sumNights, trimNights } from "@/modules/bookings/nights";

const part = (from: string, to: string, price: string) => ({
  id: from,
  roomId: from,
  typeId: "t",
  room: "1",
  from,
  to,
  price,
});
const stay = [
  part("2026-12-30", "2027-01-01", "1000.00"),
  part("2027-01-01", "2027-01-04", "1500.00"),
];

test("ранний выезд снимает непрожитые ночи, но первая оплачивается всегда", () => {
  expect(sumNights(stay)).toBe(6500);
  expect(sumNights(trimNights(stay, "2027-01-02"))).toBe(3500);
  expect(sumNights(trimNights(stay, earliestEnd(stay, "2026-12-30")))).toBe(1000);
  expect(trimNights(stay, "2027-01-01")).toHaveLength(1);
});

test("гость сейчас в последнем начавшемся номере", () => {
  expect(findCurrent(stay, "2026-12-31").price).toBe("1000.00");
  expect(findCurrent(stay, "2027-01-01").price).toBe("1500.00");
  expect(findCurrent(stay, "2026-12-01").price).toBe("1000.00");
});
