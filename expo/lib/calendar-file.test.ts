import { expect, test } from "bun:test";

import { pickupCalendarFile } from "./calendar-file";

test("the pickup is an all-day event on the pickup day, with no time and no place", () => {
  const file = pickupCalendarFile({
    requestId: "r1",
    toolName: "Hammer drill, 18V",
    ownerName: "Sam",
    date: "2026-01-10",
    now: new Date("2026-01-08T09:00:00Z"),
  });
  expect(file).toContain("DTSTART;VALUE=DATE:20260110");
  expect(file).toContain("DTEND;VALUE=DATE:20260111");
  expect(file).toContain("SUMMARY:Pick up Hammer drill\\, 18V from Sam");
  expect(file).not.toContain("LOCATION");
  expect(file).not.toMatch(/DTSTART[^\r\n]*T\d{6}/);
});

test("the day after the last day of a month is the first of the next", () => {
  expect(pickupCalendarFile({ requestId: "r", toolName: "Saw", ownerName: "Sam", date: "2026-01-31" })).toContain("DTEND;VALUE=DATE:20260201");
});
