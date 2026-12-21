import { describe, expect, it } from "vitest";
import { fitWithin, isPhotoFile, looksLikeHeic } from "./preparePhoto";

describe("fitWithin", () => {
  it("shrinks a large photo so its long edge is 1600 px", () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
  });

  it("never enlarges a small photo", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1600, 900)).toEqual({ width: 1600, height: 900 });
  });
});

describe("iPhone photos", () => {
  it("recognises HEIC by type or by file name", () => {
    expect(looksLikeHeic({ name: "IMG_0001.HEIC", type: "" })).toBe(true);
    expect(looksLikeHeic({ name: "photo", type: "image/heif" })).toBe(true);
    expect(looksLikeHeic({ name: "saw.jpg", type: "image/jpeg" })).toBe(false);
  });

  it("accepts HEIC files the browser could not label, and refuses non-photos", () => {
    expect(isPhotoFile({ name: "IMG_0001.heic", type: "" })).toBe(true);
    expect(isPhotoFile({ name: "notes.pdf", type: "application/pdf" })).toBe(false);
  });
});
