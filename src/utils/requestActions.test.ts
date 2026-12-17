import { describe, expect, it } from "vitest";
import { allowedRequestActions, isRequestOverdue, requestStatusAfter } from "./requestActions";

describe("request steps", () => {
  it("lets only the owner answer a pending request", () => {
    expect(allowedRequestActions("owner", "pending")).toEqual(["approve", "deny"]);
    expect(allowedRequestActions("requester", "pending")).toEqual(["cancel"]);
  });

  it("lets the borrower start a return while the tool is picked up or overdue", () => {
    expect(allowedRequestActions("requester", "picked_up")).toEqual(["start_return"]);
    expect(allowedRequestActions("requester", "overdue")).toEqual(["start_return"]);
    expect(allowedRequestActions("owner", "picked_up")).toEqual([]);
    expect(requestStatusAfter("start_return")).toBe("return_pending");
  });

  it("lets only the owner confirm a return", () => {
    expect(allowedRequestActions("owner", "return_pending")).toEqual(["confirm_return"]);
    expect(allowedRequestActions("requester", "return_pending")).toEqual([]);
    expect(requestStatusAfter("confirm_return")).toBe("returned");
  });

  it("allows nothing once a request is finished", () => {
    for (const status of ["returned", "denied", "canceled"]) {
      expect(allowedRequestActions("owner", status)).toEqual([]);
      expect(allowedRequestActions("requester", status)).toEqual([]);
    }
  });

  it("is overdue only after the last day, and never once returned", () => {
    expect(isRequestOverdue("picked_up", "2026-12-17", "2026-12-17")).toBe(false);
    expect(isRequestOverdue("picked_up", "2026-12-16", "2026-12-17")).toBe(true);
    expect(isRequestOverdue("returned", "2026-12-01", "2026-12-17")).toBe(false);
    expect(isRequestOverdue("pending", "2026-12-01", "2026-12-17")).toBe(false);
  });
});
