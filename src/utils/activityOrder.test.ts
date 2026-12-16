import { activityHeadline, sortByUrgency, type ActivityLike } from "./activityOrder";

const item = (tool_name: string, over: Partial<ActivityLike>): ActivityLike => ({
  type: "lending",
  status: "picked_up",
  other_party_name: "Sam",
  tool_name,
  ...over,
});

describe("dashboard activity order", () => {
  it("puts overdue first, then items needing my action, then the rest", () => {
    const sorted = sortByUrgency([
      item("waiting", { type: "pending_from_me", status: "pending" }),
      item("lent out", {}),
      item("approve me", { type: "pending_to_me", status: "pending" }),
      item("late", { isOverdue: true }),
      item("return me", { type: "borrowing", status: "picked_up" }),
    ]);
    expect(sorted.map((a) => a.tool_name)).toEqual(["late", "approve me", "return me", "waiting", "lent out"]);
  });

  it("describes who has what", () => {
    expect(activityHeadline(item("Drill", {}))).toBe("Sam has your Drill");
    expect(activityHeadline(item("Drill", { type: "borrowing" }))).toBe("You have Sam's Drill");
  });
});
