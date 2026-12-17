import { expect, test } from "bun:test";

import type { ToolRequest } from "./example-data";
import { answered, canAnswer } from "./requests";

const req = (over: Partial<ToolRequest>): ToolRequest => ({
  id: "r", direction: "received", toolId: "t", person: "P", fromInDays: 1, toInDays: 2, status: "pending", ...over,
});

test("only a pending request I received can be answered", () => {
  expect(canAnswer(req({}))).toBe(true);
  expect(canAnswer(req({ direction: "sent" }))).toBe(false);
  expect(canAnswer(req({ status: "approved" }))).toBe(false);
});

test("approving changes only that request, and never one already answered", () => {
  const list = [req({ id: "a" }), req({ id: "b", status: "declined" })];
  expect(answered(list, "a", "approved").map((r) => r.status)).toEqual(["approved", "declined"]);
  expect(answered(list, "b", "approved").map((r) => r.status)).toEqual(["pending", "declined"]);
});
