import { describe, expect, it } from "vitest";
import {
  FIELD_MS,
  LABEL_CHIP_MS,
  MAX_MOMENT_MS,
  MOMENT_MS,
  PARTS,
  fieldDelay,
  labelChipDelay,
  settleDelay,
} from "./motionTimings";

describe("motion timings", () => {
  it("keeps every one-off moment at 1.2s or less", () => {
    for (const ms of Object.values(MOMENT_MS))
      expect(ms).toBeLessThanOrEqual(MAX_MOMENT_MS);
  });

  it("ends every part inside its moment", () => {
    for (const [moment, parts] of Object.entries(PARTS)) {
      for (const [start, length] of Object.values(parts)) {
        expect(start + length).toBeLessThanOrEqual(
          MOMENT_MS[moment as keyof typeof PARTS],
        );
      }
    }
  });

  it("fills fields 0.2s apart and finishes within 1.2s however many there are", () => {
    expect(fieldDelay(1) - fieldDelay(0)).toBe(200);
    for (let index = 0; index < 11; index++)
      expect(fieldDelay(index) + FIELD_MS).toBeLessThanOrEqual(1200);
  });

  it("shows label chips 0.3s apart inside their moment", () => {
    expect(labelChipDelay(1)).toBe(300);
    expect(labelChipDelay(9) + LABEL_CHIP_MS).toBeLessThanOrEqual(
      MOMENT_MS.labelChips,
    );
  });

  it("fits twenty added tools into the tool-added moment", () => {
    const [, settle] = PARTS.toolAdded.settle;
    expect(settleDelay(19, 20) + settle).toBeLessThanOrEqual(
      MOMENT_MS.toolAdded,
    );
    expect(settleDelay(0, 1)).toBe(0);
  });
});
