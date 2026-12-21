import { expect, test } from "bun:test";

import { requestIdFrom } from "./push-payload";

const id = "0b0e6a51-6c0f-4c59-9b63-6f4f0a0c1d2e";

test("a tapped approval notification opens its request", () => {
  expect(requestIdFrom({ requestId: id })).toBe(id);
  expect(requestIdFrom({ body: { requestId: id } })).toBe(id);
});

test("a notification without a request opens nothing", () => {
  expect(requestIdFrom({})).toBeNull();
  expect(requestIdFrom(null)).toBeNull();
  expect(requestIdFrom({ requestId: "../profile" })).toBeNull();
});
