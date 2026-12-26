import type { Worker } from "node:worker_threads";
import { describe, expect, it, vi } from "vitest";
import { generateWords } from "./index.js";
import type { WorkerBatchReply, WorkerBatchRequest } from "./parallel-worker.js";
import { createWordPool } from "./parallel.js";

/** Starts a two-worker pool and returns its worker threads with it. */
async function startPool() {
  const workers: Worker[] = [];
  const onWorker = (worker: Worker) => { workers.push(worker); };
  process.on("worker", onWorker);
  const pool = createWordPool({ workers: 2 });
  await pool.generateStrings(500, { seed: 1 });
  process.off("worker", onWorker);
  expect(workers).toHaveLength(2);
  return { pool, workers };
}

/** Keeps every reply of each worker, in the order they come back. */
function keepReplies(workers: Worker[]): WorkerBatchReply[][] {
  return workers.map((worker) => {
    const replies: WorkerBatchReply[] = [];
    worker.on("message", (reply: WorkerBatchReply) => { replies.push(reply); });
    return replies;
  });
}

const wordsIn = (replies: WorkerBatchReply[]): number => replies.reduce(
  (sum, { results }) => sum + (results.packed ? results.clean.split("\0").length : results.items.length), 0,
);

/** Runs `action` and returns every promise rejection that nothing handled. */
async function unhandledDuring(action: () => Promise<void>): Promise<unknown[]> {
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => { unhandled.push(reason); };
  process.on("unhandledRejection", onUnhandled);
  try {
    await action();
    await new Promise((done) => { setTimeout(done, 20); });
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
  return unhandled;
}

describe("worker replies", () => {
  it("come from workers with a small heap for short-lived objects", { timeout: 30_000 }, async () => {
    const { pool, workers } = await startPool();
    const limits = workers.map(({ resourceLimits }) => resourceLimits?.maxYoungGenerationSizeMb);
    await pool.close();
    expect(limits).toEqual([48, 48]);
  });

  it("sends full words back in small packed replies", { timeout: 30_000 }, async () => {
    const { pool: smallPool, workers } = await startPool();
    const replies: WorkerBatchReply[] = [];
    for (const worker of workers) worker.on("message", (reply: WorkerBatchReply) => { replies.push(reply); });
    try {
      const words = await smallPool.generateWords(4_001, { seed: 21 });
      expect(words).toStrictEqual(generateWords(4_001, { seed: 21 }));
    } finally {
      await smallPool.close();
    }
    const sizes = replies.map(({ results }) => ("clean" in results ? results.clean.split("\0").length : Infinity));
    expect(replies.every(({ results }) => "phonemes" in results)).toBe(true);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(250);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(4_001);
  });

  it("come back for a small batch first, then for equal ones in the order of the calls", { timeout: 30_000 }, async () => {
    const { pool: sharedPool, workers } = await startPool();
    const replies = keepReplies(workers);
    const batches = await Promise.all([
      sharedPool.generateStrings(3_000, { seed: 25 }),
      sharedPool.generateCompact(3_000, { seed: 25 }),
      sharedPool.generateWords(600, { seed: 26 }),
    ]);
    await sharedPool.close();
    const large = generateWords(3_000, { seed: 25 });
    expect(batches[0]).toEqual(large.map(({ written }) => written.clean));
    expect(batches[1]).toEqual(large.map(({ written, pronunciation }) => ({ ...written, pronunciation })));
    expect(batches[2]).toEqual(generateWords(600, { seed: 26 }));
    for (const answered of replies) {
      const formats = answered.map(({ format }) => format);
      expect(wordsIn(answered.slice(0, formats.indexOf("word")))).toBeLessThan(1_250);
      expect(formats.lastIndexOf("string")).toBeLessThan(formats.indexOf("compact"));
    }
  });

  it("come back for a large batch in every other turn, however many small ones wait", { timeout: 30_000 }, async () => {
    const { pool: sharedPool, workers } = await startPool();
    const replies = keepReplies(workers);
    await Promise.all([
      sharedPool.generateStrings(3_000, { seed: 27 }),
      ...Array.from({ length: 12 }, (_, i) => sharedPool.generateCompact(500, { seed: 28 + i })),
    ]);
    await sharedPool.close();
    for (const answered of replies) {
      const formats = answered.map(({ format }) => format);
      const untilLargeIsDone = formats.slice(0, formats.lastIndexOf("string")).join(" ");
      expect(untilLargeIsDone).toContain("compact");
      expect(untilLargeIsDone).not.toContain("compact compact");
    }
  });

  it("rejects a batch once when several of its shards fail, then runs the next batch", { timeout: 30_000 }, async () => {
    const { pool: failingPool, workers } = await startPool();
    for (const worker of workers) {
      const post = worker.postMessage.bind(worker);
      vi.spyOn(worker, "postMessage").mockImplementationOnce((request: WorkerBatchRequest) => {
        post({ ...request, options: { syllableCount: 99 } });
      });
    }
    const unhandled = await unhandledDuring(async () => {
      await expect(failingPool.generateWords(6_000, { seed: 22 })).rejects.toThrow(RangeError);
      expect(await failingPool.generateWords(3_000, { seed: 22 })).toEqual(generateWords(3_000, { seed: 22 }));
      await failingPool.close();
    });
    expect(unhandled).toEqual([]);
  });

  it("rejects a batch whose worker dies, then replaces the worker", { timeout: 30_000 }, async () => {
    const { pool: dyingPool, workers } = await startPool();
    const unhandled = await unhandledDuring(async () => {
      const batch = dyingPool.generateWords(6_000, { seed: 23 });
      void workers[0].terminate();
      await expect(batch).rejects.toThrow("WordPool worker exited");
      expect(await dyingPool.generateWords(3_000, { seed: 23 })).toEqual(generateWords(3_000, { seed: 23 }));
      await dyingPool.close();
    });
    expect(unhandled).toEqual([]);
  });

  it("rejects a running batch on close", { timeout: 30_000 }, async () => {
    const { pool: closingPool } = await startPool();
    const unhandled = await unhandledDuring(async () => {
      const batch = expect(closingPool.generateWords(6_000, { seed: 24 })).rejects.toThrow("WordPool worker exited");
      await closingPool.close();
      await batch;
    });
    expect(unhandled).toEqual([]);
  });
});
