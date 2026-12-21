import { expect, test } from "bun:test";

import { fitWithin, MAX_PHOTOS_PER_PICK, PHOTO_MAX_EDGE } from "./photo-size";

test("photos are shrunk to 1600 px on the long edge", () => {
  expect(PHOTO_MAX_EDGE).toBe(1600);
  expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
  expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
});

test("a small photo is never enlarged", () => {
  expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
});

test("up to 20 photos can be picked at once", () => {
  expect(MAX_PHOTOS_PER_PICK).toBe(20);
});
