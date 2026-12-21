import { describe, expect, it } from "vitest";
import { createQueue, RetryLater } from "./analysisQueue";

const deferred = () => {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
};
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("photo check queue", () => {
  it("checks three photos at a time and starts the next as soon as one finishes", async () => {
    const queue = createQueue();
    const gates = Array.from({ length: 5 }, deferred);
    const started: number[] = [];
    const done = gates.map((gate, index) =>
      queue.add(async () => {
        started.push(index);
        await gate.promise;
        return index;
      }),
    );

    await tick();
    expect(started).toEqual([0, 1, 2]);

    gates[1]?.release();
    await tick();
    expect(started).toEqual([0, 1, 2, 3]);

    gates.forEach((gate) => gate.release());
    expect(await Promise.all(done)).toEqual([0, 1, 2, 3, 4]);
  });

  it("tries a rate-limited check again, then gives up after two retries", async () => {
    const waits: number[] = [];
    const queue = createQueue({ wait: async (ms) => void waits.push(ms) });

    let calls = 0;
    const result = await queue.add(async () => {
      calls += 1;
      if (calls < 3) throw new RetryLater();
      return "ok";
    });
    expect(result).toBe("ok");
    expect(waits).toEqual([1500, 3000]);

    await expect(queue.add(async () => Promise.reject(new RetryLater()))).rejects.toBeInstanceOf(RetryLater);
  });

  it("a failed check does not stop the others", async () => {
    const queue = createQueue();
    const failing = queue.add(async () => Promise.reject(new Error("unreadable")));
    const fine = queue.add(async () => "fine");
    await expect(failing).rejects.toThrow("unreadable");
    expect(await fine).toBe("fine");
  });
});
