/** How many photos are checked at the same time, as on the website. */
export const CHECKS_AT_ONCE = 3;

/** Thrown by a job that should be tried again a little later (the photo scanner is briefly busy). */
export class RetryLater extends Error {
  constructor(message = "Try again later") {
    super(message);
    this.name = "RetryLater";
  }
}

export interface QueueOptions {
  concurrency?: number;
  /** Extra attempts after a RetryLater. */
  retries?: number;
  /** Pause before attempt n (1 = first retry). */
  delayMs?: (attempt: number) => number;
  wait?: (ms: number) => Promise<void>;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Runs jobs a few at a time, in the order they were added; more can be added while it runs.
 * A job that throws RetryLater is repeated after a pause; any other error rejects that job only.
 */
export function createQueue({
  concurrency = CHECKS_AT_ONCE,
  retries = 2,
  delayMs = (attempt) => 1500 * 2 ** (attempt - 1),
  wait = sleep,
}: QueueOptions = {}) {
  const waiting: (() => Promise<void>)[] = [];
  let running = 0;

  const pump = () => {
    while (running < concurrency) {
      const next = waiting.shift();
      if (!next) return;
      running += 1;
      void next().finally(() => {
        running -= 1;
        pump();
      });
    }
  };

  return {
    add<T>(job: () => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        waiting.push(async () => {
          for (let attempt = 0; ; attempt += 1) {
            try {
              resolve(await job());
              return;
            } catch (error) {
              if (error instanceof RetryLater && attempt < retries) {
                await wait(delayMs(attempt + 1));
                continue;
              }
              reject(error);
              return;
            }
          }
        });
        pump();
      });
    },
  };
}
