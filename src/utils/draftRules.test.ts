import { describe, expect, it } from "vitest";
import { emptyDraftFields, isUnsure, mergeAnalysis, normalizeConfidence, type ToolAnalysis } from "./draftRules";

const categories = [
  { id: "cat-power", name: "Power Tools" },
  { id: "cat-garden", name: "Garden" },
];

const hammerDrill: ToolAnalysis = {
  tool_name: "Hammer drill",
  tool_type: "hammer_drill",
  brand: "Skil",
  category: "Power Tools",
  condition: "good",
  power_source: "corded",
  confidence: 94,
  short_description: "Corded hammer drill for masonry.",
  common_uses: ["Hanging shelves", "Fitting wall plugs"],
  alternatives: [{ tool_name: "Rotary hammer" }, { tool_name: "Drill driver" }],
};

describe("confidence threshold", () => {
  it("flags answers below 70 and accepts 70 and above", () => {
    expect(isUnsure(69)).toBe(true);
    expect(isUnsure(70)).toBe(false);
    expect(isUnsure(94)).toBe(false);
  });

  it("reads a fraction as a percentage and a missing score as 0", () => {
    expect(normalizeConfidence(0.94)).toBe(94);
    expect(normalizeConfidence(undefined)).toBe(0);
    expect(normalizeConfidence(140)).toBe(100);
  });
});

describe("mergeAnalysis", () => {
  it("fills an empty draft and marks every field the AI filled", () => {
    const result = mergeAnalysis(emptyDraftFields(), hammerDrill, categories);
    expect(result.status).toBe("ready");
    expect(result.confidence).toBe(94);
    expect(result.fields.name).toBe("Hammer drill");
    expect(result.fields.category_id).toBe("cat-power");
    expect(result.fields.common_uses).toBe("- Hanging shelves\n- Fitting wall plugs");
    expect(result.aiFilled).toEqual(
      expect.arrayContaining(["name", "brand", "tool_type", "category_id", "condition", "power_source"]),
    );
  });

  it("never overwrites what the person already typed", () => {
    const typed = { ...emptyDraftFields(), name: "Dad's old drill", brand: "Bosch" };
    const result = mergeAnalysis(typed, hammerDrill, categories);
    expect(result.fields.name).toBe("Dad's old drill");
    expect(result.fields.brand).toBe("Bosch");
    expect(result.aiFilled).not.toContain("name");
    expect(result.aiFilled).not.toContain("brand");
    expect(result.fields.power_source).toBe("corded");
  });

  it("leaves the name empty and offers up to three names when the AI is unsure", () => {
    const result = mergeAnalysis(
      emptyDraftFields(),
      {
        ...hammerDrill,
        tool_name: "Miter saw",
        confidence: 55,
        alternatives: [{ tool_name: "Chop saw" }, { tool_name: "Table saw" }, { tool_name: "miter saw" }, { tool_name: "Band saw" }],
      },
      categories,
    );
    expect(result.status).toBe("unsure");
    expect(result.fields.name).toBeNull();
    expect(result.alternatives.map((a) => a.tool_name)).toEqual(["Miter saw", "Chop saw", "Table saw"]);
  });

  it("drops a category, condition or power source that is not one of ours", () => {
    const result = mergeAnalysis(
      emptyDraftFields(),
      { ...hammerDrill, category: "Ladders & Scaffolding", condition: "like new", power_source: "solar" },
      categories,
    );
    expect(result.fields.category_id).toBeNull();
    expect(result.fields.condition).toBeNull();
    expect(result.fields.power_source).toBeNull();
  });
});
