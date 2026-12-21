import { expect, test } from "bun:test";

import { CHECKS_AT_ONCE, createQueue, RetryLater } from "./queue";

test("checks three photos at a time", async () => {
  expect(CHECKS_AT_ONCE).toBe(3);
  const queue = createQueue();
  let running = 0;
  let most = 0;
  const job = async () => {
    running += 1;
    most = Math.max(most, running);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running -= 1;
  };
  await Promise.all(Array.from({ length: 8 }, () => queue.add(job)));
  expect(most).toBe(3);
});

test("a busy scanner is tried again, any other failure is not", async () => {
  const queue = createQueue({ wait: async () => {} });
  let attempts = 0;
  const result = await queue.add(async () => {
    attempts += 1;
    if (attempts < 3) throw new RetryLater();
    return "ok";
  });
  expect(result).toBe("ok");
  expect(attempts).toBe(3);

  let failures = 0;
  await expect(
    queue.add(async () => {
      failures += 1;
      throw new Error("broken");
    }),
  ).rejects.toThrow("broken");
  expect(failures).toBe(1);
});
