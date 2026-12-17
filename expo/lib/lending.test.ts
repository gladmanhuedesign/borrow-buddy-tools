import { expect, test } from "bun:test";

import type { Activity } from "./example-data";
import { isOverdue, nextAction, sortByUrgency } from "./lending";

const loan = (over: Partial<Activity>): Activity => ({
  id: "x", kind: "lending", toolId: "t", person: "P", status: "picked_up", dueInDays: 3, ...over,
});

test("a borrower can start a return, also when overdue", () => {
  expect(nextAction(loan({ kind: "borrowing", status: "picked_up", dueInDays: -2 }))).toBe("start_return");
});

test("a lender confirms only once the return was started", () => {
  expect(nextAction(loan({ kind: "lending", status: "picked_up" }))).toBeNull();
  expect(nextAction(loan({ kind: "lending", status: "return_pending" }))).toBe("confirm_return");
});

test("a request is never overdue", () => {
  expect(isOverdue(loan({ kind: "request", status: "pending", dueInDays: -1 }))).toBe(false);
});

test("overdue comes first, then what needs my action, then the rest", () => {
  const order = sortByUrgency([
    loan({ id: "rest" }),
    loan({ id: "action", status: "return_pending", dueInDays: 5 }),
    loan({ id: "overdue", dueInDays: -1 }),
  ]).map((a) => a.id);
  expect(order).toEqual(["overdue", "action", "rest"]);
});
