import { describe, expect, it } from "vitest";

import { approvalPushText, phonesToNotify, pickupDay } from "./approvalPush";

describe("request approved notification", () => {
  it("shows the pickup day with no time", () => {
    expect(pickupDay("2026-01-10")).toBe("Sat 10 Jan");
    expect(pickupDay("2026-12-31")).toBe("Thu 31 Dec");
  });

  it("is worded as agreed", () => {
    expect(approvalPushText({ ownerName: "Sam Carter", toolName: "Hammer drill", startDate: "2026-01-10" })).toEqual({
      title: "Sam said yes",
      body: "Hammer drill · pick up Sat 10 Jan",
    });
  });

  it("still reads well without a name", () => {
    expect(approvalPushText({ ownerName: null, toolName: "Ladder", startDate: "2026-01-10" }).title).toBe(
      "The owner said yes",
    );
  });

  it("goes only to a phone whose latest sign-in was the borrower's", () => {
    const mine = [
      { token: "phone-a", updated_at: "2026-01-02T00:00:00Z" },
      { token: "phone-b", updated_at: "2026-01-02T00:00:00Z" },
    ];
    const others = [
      { token: "phone-a", updated_at: "2026-01-03T00:00:00Z" },
      { token: "phone-b", updated_at: "2026-01-01T00:00:00Z" },
    ];
    const { send, stale } = phonesToNotify(mine, others);
    expect(send.map((phone) => phone.token)).toEqual(["phone-b"]);
    expect(stale.map((phone) => phone.token)).toEqual(["phone-a"]);
  });
});
