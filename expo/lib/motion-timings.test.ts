import { expect, test } from "bun:test";

import {
  FIELD_MS,
  FIELD_STAGGER_MS,
  fieldDelay,
  LABEL_CHIP_MS,
  labelChipDelay,
  MAX_MOMENT_MS,
  MOMENT_MS,
  PARTS,
  settleDelay,
} from "./motion-timings";

test("no one-off moment is longer than 1.2 seconds", () => {
  expect(MAX_MOMENT_MS).toBe(1200);
  for (const length of Object.values(MOMENT_MS)) expect(length).toBeLessThanOrEqual(1200);
});

test("every part of a moment ends inside it", () => {
  for (const [moment, parts] of Object.entries(PARTS)) {
    for (const [start, length] of Object.values(parts)) {
      expect(start + length).toBeLessThanOrEqual(MOMENT_MS[moment as keyof typeof PARTS]);
    }
  }
});

test("fields fill in 0.2s apart and the whole reveal fits in 1.2s", () => {
  expect(FIELD_STAGGER_MS).toBe(200);
  expect(fieldDelay(1) - fieldDelay(0)).toBe(200);
  for (let index = 0; index < 30; index++) expect(fieldDelay(index) + FIELD_MS).toBeLessThanOrEqual(1200);
});

test("label chips appear 0.3s apart and end on time", () => {
  expect(labelChipDelay(1)).toBe(300);
  for (let index = 0; index < 10; index++) expect(labelChipDelay(index) + LABEL_CHIP_MS).toBeLessThanOrEqual(MOMENT_MS.labelChips);
});

test("any number of added tools settles inside the moment", () => {
  for (const count of [1, 2, 5, 20]) {
    expect(settleDelay(count - 1, count) + PARTS.toolAdded.settle[1]).toBeLessThanOrEqual(MOMENT_MS.toolAdded);
  }
});
