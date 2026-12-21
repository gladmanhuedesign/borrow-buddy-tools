import { describe, expect, it } from "vitest";
import { pickupCalendarFile, pickupDayLabel } from "./calendarFile";

describe("pickup day", () => {
  it("shows the date only", () => {
    expect(pickupDayLabel("2026-01-10")).toBe("Sat 10 Jan");
  });
});

describe("pickup calendar file", () => {
  const file = pickupCalendarFile({
    requestId: "r1",
    toolName: "Hammer drill, 18V",
    ownerName: "Sam",
    date: "2026-01-31",
    now: new Date("2026-01-02T03:04:05.678Z"),
  });

  it("is an all-day event on the pickup day", () => {
    expect(file).toContain("DTSTART;VALUE=DATE:20260131\r\n");
    expect(file).toContain("DTEND;VALUE=DATE:20260201\r\n");
    expect(file).toContain("DTSTAMP:20260102T030405Z\r\n");
  });

  it("has no time of day and no place", () => {
    expect(file).not.toMatch(/DTSTART[^\r\n]*T\d/);
    expect(file).not.toContain("LOCATION");
  });

  it("names the tool and the owner", () => {
    expect(file).toContain("SUMMARY:Pick up Hammer drill\\, 18V from Sam\r\n");
  });
});
