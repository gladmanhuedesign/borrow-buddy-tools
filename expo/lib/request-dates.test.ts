import { expect, test } from "bun:test";

import { datesProblem, dayKey, firstName, pickupDay } from "./request-dates";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 15, 30);

test("the pickup day shows a date and no time", () => {
  expect(pickupDay("2026-01-10")).toBe("Sat 10 Jan");
});

test("a picked day is sent as that calendar day", () => {
  expect(dayKey(day(2026, 1, 10))).toBe("2026-01-10");
});

test("a request can't start in the past or end before it starts", () => {
  const today = day(2026, 1, 10);
  expect(datesProblem(day(2026, 1, 9), day(2026, 1, 12), today)).toBe("The first day can't be in the past");
  expect(datesProblem(day(2026, 1, 12), day(2026, 1, 11), today)).toBe("The last day can't be before the first day");
  expect(datesProblem(day(2026, 1, 10), day(2026, 1, 10), today)).toBeNull();
});

test("the owner is called by their first name", () => {
  expect(firstName("Sam Carter")).toBe("Sam");
});
