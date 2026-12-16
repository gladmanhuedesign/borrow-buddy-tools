import { hasAnyStructuredSection, pickSummary, ToolSections } from "./toolSections";

describe("tool content rules", () => {
  it("does not count the hidden long description, what's included or tips & tricks as sections", () => {
    const legacyOnly = {
      description: "A long legacy description of use",
      whats_included: "- 2 batteries",
      tips_and_tricks: "- Let the blade do the work",
    } as ToolSections;
    expect(hasAnyStructuredSection(legacyOnly)).toBe(false);
  });

  it("counts each kept section", () => {
    expect(hasAnyStructuredSection({ short_description: "A cordless drill." })).toBe(true);
    expect(hasAnyStructuredSection({ common_uses: "- Drilling holes" })).toBe(true);
    expect(hasAnyStructuredSection({ how_to_use: "- Insert the bit" })).toBe(true);
    expect(hasAnyStructuredSection({ common_projects: "- Hanging shelves" })).toBe(true);
    expect(hasAnyStructuredSection({ safety_tips: "- Wear safety glasses" })).toBe(true);
  });

  it("uses the short description only for summaries, never the long description", () => {
    expect(pickSummary("  A cordless drill.  ")).toBe("A cordless drill.");
    expect(pickSummary(null)).toBe("");
    // A second argument (the old long-description fallback) must be ignored.
    const legacyCall = pickSummary as unknown as (a: string | null, b: string) => string;
    expect(legacyCall(null, "A long legacy description of use")).toBe("");
  });
});
