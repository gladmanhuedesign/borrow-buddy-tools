import { cleanPlannedTools, projectProgress, requestStatusToRowStatus } from "./projects";

describe("checklist row follows its linked request", () => {
  it.each([
    ["pending", "requested"],
    ["approved", "requested"],
    ["picked_up", "borrowed"],
    ["overdue", "borrowed"],
    ["return_pending", "borrowed"],
    ["returned", "returned"],
    ["denied", "needed"],
    ["canceled", "needed"],
  ])("%s -> %s", (requestStatus, rowStatus) => {
    expect(requestStatusToRowStatus(requestStatus)).toBe(rowStatus);
  });
});

describe("project progress", () => {
  it("counts required tools only; owned, borrowed and returned are ready", () => {
    const tools = [
      { required: true, status: "owned" },
      { required: true, status: "borrowed" },
      { required: true, status: "returned" },
      { required: true, status: "requested" },
      { required: true, status: "needed" },
      { required: false, status: "owned" },
      { required: false, status: "needed" },
    ];
    expect(projectProgress(tools)).toEqual({ ready: 3, total: 5 });
  });

  it("is 0 of 0 when nothing is required", () => {
    expect(projectProgress([{ required: false, status: "owned" }])).toEqual({ ready: 0, total: 0 });
  });
});

describe("planner output cleaning", () => {
  const allowed = ["cordless_drill", "circular_saw", "tape_measure"];

  it("drops tool types that are not in the shared list", () => {
    const out = cleanPlannedTools(
      [
        { tool_type: "cordless_drill", display_name: "Drill", required: true, reason: "Drive screws" },
        { tool_type: "magic_wand", display_name: "Wand", required: true, reason: "?" },
        { display_name: "No type", required: true, reason: "?" },
      ],
      allowed
    );
    expect(out.map((t) => t.tool_type)).toEqual(["cordless_drill"]);
  });

  it("merges duplicate types and keeps required if any duplicate is required", () => {
    const out = cleanPlannedTools(
      [
        { tool_type: "circular_saw", display_name: "Saw", required: false, reason: "" },
        { tool_type: "circular_saw", display_name: "Circular saw", required: true, reason: "Cut boards" },
      ],
      allowed
    );
    expect(out).toEqual([
      { tool_type: "circular_saw", display_name: "Saw", required: true, reason: "Cut boards" },
    ]);
  });

  it("returns an empty list for unreadable output", () => {
    expect(cleanPlannedTools(undefined, allowed)).toEqual([]);
    expect(cleanPlannedTools("nope", allowed)).toEqual([]);
  });
});
