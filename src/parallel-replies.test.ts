import type { Worker } from "node:worker_threads";
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from "vitest";
import { generateWords } from "./index.js";
import type { WorkerBatchReply, WorkerBatchRequest } from "./parallel-worker.js";
import { closeWordPool, createWordPool, generateWordStringsParallel, type WordPool } from "./parallel.js";
import { createSeededRng } from "./utils/random.js";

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

/** Keeps every reply that each worker sends during this test, in the order they come back. */
function keepReplies(workers: Worker[]): WorkerBatchReply[][] {
  return workers.map((worker) => {
    const replies: WorkerBatchReply[] = [];
    const keep = (reply: WorkerBatchReply) => { replies.push(reply); };
    worker.on("message", keep);
    onTestFinished(() => { worker.off("message", keep); });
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

/** Two running workers for every test that leaves them running, because each pool takes seconds to start. */
let pool: WordPool;
let workers: Worker[];
beforeAll(async () => { ({ pool, workers } = await startPool()); }, 30_000);
afterAll(async () => { await pool.close(); });

describe("worker replies", () => {
  it("come from workers with a small heap for short-lived objects", () => {
    expect(workers.map(({ resourceLimits }) => resourceLimits?.maxYoungGenerationSizeMb)).toEqual([48, 48]);
  });

  it("sends full words back in small packed replies", { timeout: 30_000 }, async () => {
    const kept = keepReplies(workers);
    expect(await pool.generateWords(1_001, { seed: 21 })).toStrictEqual(generateWords(1_001, { seed: 21 }));
    const replies = kept.flat();
    const sizes = replies.map(({ results }) => ("clean" in results ? results.clean.split("\0").length : Infinity));
    expect(replies.every(({ results }) => "phonemes" in results)).toBe(true);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(250);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(1_001);
  });

  it("come back for a small batch first, then for equal ones in the order of the calls", { timeout: 30_000 }, async () => {
    const replies = keepReplies(workers);
    const batches = await Promise.all([
      pool.generateStrings(2_000, { seed: 25 }),
      pool.generateCompact(2_000, { seed: 25 }),
      pool.generateWords(600, { seed: 26 }),
    ]);
    const large = generateWords(2_000, { seed: 25 });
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
    const replies = keepReplies(workers);
    await Promise.all([
      pool.generateStrings(2_000, { seed: 27 }),
      ...Array.from({ length: 6 }, (_, i) => pool.generateCompact(500, { seed: 28 + i })),
    ]);
    for (const answered of replies) {
      const formats = answered.map(({ format }) => format);
      const untilLargeIsDone = formats.slice(0, formats.lastIndexOf("string")).join(" ");
      expect(untilLargeIsDone).toContain("compact");
      expect(untilLargeIsDone).not.toContain("compact compact");
    }
  });

  it("rejects a batch once when several of its shards fail, then runs the next batch", { timeout: 30_000 }, async () => {
    for (const worker of workers) {
      const post = worker.postMessage.bind(worker);
      const spy = vi.spyOn(worker, "postMessage").mockImplementationOnce((request: WorkerBatchRequest) => {
        post({ ...request, options: { syllableCount: 99 } });
      });
      onTestFinished(() => { spy.mockRestore(); });
    }
    const unhandled = await unhandledDuring(async () => {
      // One shard for each worker, so that none is left over for the next test.
      await expect(pool.generateWords(500, { seed: 22 })).rejects.toThrow(RangeError);
      expect(await pool.generateWords(600, { seed: 22 })).toEqual(generateWords(600, { seed: 22 }));
    });
    expect(unhandled).toEqual([]);
  });
});

const spellings = (count: number, seed: number): string[] => generateWords(count, { seed }).map(({ written }) => written.clean);

describe("small batches", () => {
  it("go to the least busy of the workers that run, except traced ones", { timeout: 30_000 }, async () => {
    const replies = keepReplies(workers);
    const seeds = Array.from({ length: 6 }, (_, i) => 30 + i);
    const batches = await Promise.all(seeds.map((seed) => pool.generateStrings(100, { seed })));
    const traced = await pool.generateWords(100, { seed: 36, trace: true });
    expect(traced).toEqual(generateWords(100, { seed: 36, trace: true }));
    expect(batches).toEqual(seeds.map((seed) => spellings(100, seed)));
    expect(replies.map(wordsIn)).toEqual([300, 300]);
  });

  it.each([
    { workers: 2, sizes: [499, 20, 499, 499] },
    { workers: 1, sizes: [1_000] },
  ])("let the program go on when no worker runs: $workers workers, batches of $sizes", { timeout: 30_000 }, async ({ workers, sizes }) => {
    const started = vi.fn();
    process.on("worker", started);
    const pool = createWordPool({ workers });
    let turns = 0;
    let running = true;
    const otherWork = (): void => {
      turns++;
      if (running) setImmediate(otherWork);
    };
    setImmediate(otherWork);
    const batches = await Promise.all(sizes.map((size, i) => pool.generateStrings(size, { seed: 40 + i })));
    running = false;
    await pool.close();
    process.off("worker", started);
    expect(batches).toEqual(sizes.map((size, i) => spellings(size, 40 + i)));
    expect(started).not.toHaveBeenCalled();
    expect(turns).toBeGreaterThanOrEqual(4);
  });

  it("finish one after another when no worker runs, a short one first", { timeout: 30_000 }, async () => {
    const pool = createWordPool({ workers: 2 });
    let turns = 0;
    let running = true;
    const countTurns = (): void => {
      turns++;
      if (running) setImmediate(countTurns);
    };
    setImmediate(countTurns);
    const finished = await Promise.all([499, 499, 499, 499, 20].map(async (size) => {
      await pool.generateStrings(size, { seed: 45 });
      return turns;
    }));
    running = false;
    await pool.close();
    const [short, ...long] = [finished[4], ...finished.slice(0, 4)];
    expect(new Set(finished).size).toBe(5); // the program goes on after each of them
    expect(long).toEqual([...long].sort((a, b) => a - b));
    expect(long[0]).toBeLessThan(long[3] / 2);
    expect(short).toBeLessThan(long[1]);
  });

  it("draw from one random stream in the order of the calls", { timeout: 30_000 }, async () => {
    const sizes = [300, 20, 0, 5, 600, 100, 1, 499];
    const [rand, sameRand] = [createSeededRng(50), createSeededRng(50)];
    const batches = await Promise.all(sizes.map((size) => pool.generateWords(size, { rand })));
    expect(batches).toEqual(sizes.map((size) => generateWords(size, { rand: sameRand })));
  });
});

describe("when workers stop", () => {
  it("a dead one fails a large batch but not a small one, and the next large batch replaces it", { timeout: 30_000 }, async () => {
    const { pool: dying, workers: [doomed] } = await startPool();
    const unhandled = await unhandledDuring(async () => {
      const large = expect(dying.generateWords(2_000, { seed: 23 })).rejects.toThrow("WordPool worker exited");
      const small = dying.generateStrings(400, { seed: 60 });
      void doomed.terminate();
      await large;
      expect(await small).toEqual(spellings(400, 60));
      expect(await dying.generateStrings(400, { seed: 61 })).toEqual(spellings(400, 61));
      expect(await dying.generateWords(600, { seed: 23 })).toEqual(generateWords(600, { seed: 23 }));
      await dying.close();
    });
    expect(unhandled).toEqual([]);
  });

  it("closing the pool fails a large batch but not a small one", { timeout: 30_000 }, async () => {
    const { pool: closing } = await startPool();
    const fresh = createWordPool({ workers: 2 });
    const unhandled = await unhandledDuring(async () => {
      const large = expect(closing.generateWords(2_000, { seed: 24 })).rejects.toThrow("WordPool worker exited");
      const small = [closing, fresh].map((each) => each.generateStrings(400, { seed: 62 }));
      await Promise.all([closing.close(), fresh.close(), large]);
      for (const batch of small) expect(await batch).toEqual(spellings(400, 62));
    });
    expect(unhandled).toEqual([]);
  });
});

describe("the shared pool", () => {
  it("works where timers are plain numbers", async () => {
    const setTimer = vi.spyOn(globalThis, "setTimeout").mockReturnValue(1 as never);
    try {
      expect(await generateWordStringsParallel(20, { seed: 74 })).toEqual(spellings(20, 74));
      expect(setTimer).toHaveBeenCalledOnce();
    } finally {
      setTimer.mockRestore();
      await closeWordPool();
    }
  });

  it("lets go of its workers after a minute without use", { timeout: 30_000 }, async () => {
    let started = 0;
    let stopped = 0;
    const onWorker = (worker: Worker): void => {
      started++;
      worker.on("exit", () => { stopped++; });
    };
    const ask = async (count: number, seed: number): Promise<void> => {
      expect(await generateWordStringsParallel(count, { seed })).toEqual(spellings(count, seed));
    };
    process.on("worker", onWorker);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const setTimer = vi.spyOn(globalThis, "setTimeout");
    try {
      const long = ask(600, 70);
      await ask(20, 71);
      vi.advanceTimersByTime(120_000);
      await long;
      const workers = started;
      vi.advanceTimersByTime(59_999);
      await ask(600, 72);
      vi.advanceTimersByTime(59_999);
      await ask(600, 73);
      expect([started, stopped]).toEqual([workers, 0]);
      for (const { value } of setTimer.mock.results) expect((value as NodeJS.Timeout).hasRef()).toBe(false);

      vi.advanceTimersByTime(60_000);
      await ask(20, 74); // a new pool, since a closed one refuses
      await vi.waitFor(() => { expect([started, stopped]).toEqual([workers, workers]); }, { timeout: 10_000 });
    } finally {
      await closeWordPool();
      vi.useRealTimers();
      process.off("worker", onWorker);
    }
  });
});
