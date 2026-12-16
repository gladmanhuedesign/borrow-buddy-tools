import { describe, expect, it } from "vitest";
import { overLimit, pickToolPhoto, stockImagePrompt } from "./toolPhoto";

const standIns: Record<string, string> = { claw_hammer: "https://x/claw_hammer.webp" };
const standInFor = (slug: string) => standIns[slug] ?? null;

describe("pickToolPhoto", () => {
  it("a real photo always wins over the stand-in", () => {
    expect(pickToolPhoto({ imageUrl: "https://x/mine.jpg", toolType: "claw_hammer" }, standInFor)).toEqual({
      url: "https://x/mine.jpg",
      isStandIn: false,
    });
  });

  it("a tool without a photo shows its type's stand-in", () => {
    expect(pickToolPhoto({ imageUrl: null, toolType: "claw_hammer" }, standInFor)).toEqual({
      url: "https://x/claw_hammer.webp",
      isStandIn: true,
    });
    expect(pickToolPhoto({ imageUrl: "", toolType: "claw_hammer" }, standInFor).isStandIn).toBe(true);
  });

  it("keeps the grey tile until the type's stand-in exists", () => {
    expect(pickToolPhoto({ imageUrl: null, toolType: "jigsaw" }, standInFor)).toEqual({ url: null, isStandIn: false });
  });

  it("a tool with no tool type keeps the grey tile", () => {
    expect(pickToolPhoto({ imageUrl: null, toolType: null }, standInFor)).toEqual({ url: null, isStandIn: false });
  });
});

describe("stand-in photo limits", () => {
  it("allows 5 per user per hour and 30 per day in total", () => {
    expect(overLimit(4, 29)).toBeNull();
    expect(overLimit(5, 0)).toBe("user");
    expect(overLimit(0, 30)).toBe("global");
  });
});

describe("stockImagePrompt", () => {
  it("names the tool type and bans brands, logos and text", () => {
    const prompt = stockImagePrompt("Claw Hammer");
    expect(prompt).toContain("typical claw hammer");
    expect(prompt).toMatch(/no brand names, no logos and no readable text/);
  });
});
