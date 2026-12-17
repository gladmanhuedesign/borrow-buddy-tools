import { describe, expect, test } from "bun:test";

import { afterAction, isActive, nextAction, sortByUrgency, type ToolRequest } from "./request-rules";

const base: ToolRequest = {
  id: "r1",
  sentByMe: true,
  status: "picked_up",
  statusLabel: "Picked Up",
  overdue: false,
  startDate: "2026-12-10",
  endDate: "2026-12-20",
  personName: "Daniel",
  tool: {
    id: "t1",
    name: "Miter saw",
    toolType: "miter_saw",
    typeLabel: "Miter saw",
    description: "",
    status: "borrowed",
    photoUrl: null,
    ownerId: "u2",
    ownerName: "Daniel",
    mine: false,
  },
  canAnswer: false,
  canCancel: false,
  canConfirmPickup: false,
  canStartReturn: true,
  canConfirmReturn: false,
};

describe("requests on the phone", () => {
  test("overdue loans come first, then what needs me, then the rest by due date", () => {
    const waiting = { ...base, id: "wait", canStartReturn: false, endDate: "2026-12-18" };
    const mine = { ...base, id: "mine", endDate: "2026-12-25" };
    const late = { ...base, id: "late", overdue: true, endDate: "2026-12-30" };
    expect(sortByUrgency([waiting, mine, late]).map((r) => r.id)).toEqual(["late", "mine", "wait"]);
  });

  test("a borrower's next step is to start the return, an owner's is to confirm it", () => {
    expect(nextAction(base)).toBe("start_return");
    expect(nextAction({ ...base, canStartReturn: false, canConfirmReturn: true })).toBe("confirm_return");
    expect(nextAction({ ...base, canStartReturn: false })).toBe(null);
  });

  test("after a tap the request shows its new status and offers no second step", () => {
    const started = afterAction(base, "start_return");
    expect(started.status).toBe("return_pending");
    expect(nextAction(started)).toBe(null);
  });

  test("returned and denied requests leave the home screen", () => {
    expect(isActive(base)).toBe(true);
    expect(isActive(afterAction(base, "confirm_return"))).toBe(false);
    expect(isActive(afterAction({ ...base, status: "pending" }, "deny"))).toBe(false);
  });
});
