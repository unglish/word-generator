import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import type { Worker } from "node:worker_threads";
import { afterAll, describe, expect, it, onTestFinished, vi } from "vitest";
import type { LanguageConfig } from "./config/language.js";
import { createGenerator, createSeededRng, englishConfig, generateWords } from "./index.js";
import {
  closeWordPool, createWordPool, generateCompactWordsParallel, generateWordsParallel, generateWordStringsParallel, type WordPoolOptions,
} from "./parallel.js";
import { cvLanguage } from "./test-support/cv-language.js";
import type { Word, WordGenerationOptions } from "./types.js";

const compact = ({ written, pronunciation }: Word) => ({ ...written, pronunciation });
const spelling = ({ written }: Word) => written.clean;
const spellings = (count: number, seed: number) => generateWords(count, { seed }).map(spelling);

/** A pool that closes after the test. */
function openPool(options: WordPoolOptions) {
  const pool = createWordPool(options);
  onTestFinished(() => pool.close());
  return pool;
}

/** The workers that start during the test. */
function watchWorkers(): Worker[] {
  const workers: Worker[] = [];
  const keep = (worker: Worker) => { workers.push(worker); };
  process.on("worker", keep);
  onTestFinished(() => { process.off("worker", keep); });
  return workers;
}

/** Promise rejections that nothing handled during the test. */
function watchRejections(): unknown[] {
  const reasons: unknown[] = [];
  const keep = (reason: unknown) => { reasons.push(reason); };
  process.on("unhandledRejection", keep);
  onTestFinished(() => { process.off("unhandledRejection", keep); });
  return reasons;
}

/** One running pool for the tests that leave it running, because its workers take seconds to start. */
const pool = createWordPool({ workers: 2 });
afterAll(async () => { await pool.close(); });

describe("a batch from a word pool", () => {
  it.each<[string, () => WordGenerationOptions]>([
    ["affixes", () => ({ seed: 42 })], ["bare roots", () => ({ seed: 42, morphology: false })], ["a chosen length", () => ({ seed: 103, syllableCount: 3 })],
    ["traces", () => ({ seed: 77, trace: true })], ["a custom stream", () => ({ rand: createSeededRng(1234) })],
  ])("has the words of generateWords, with %s", async (_, options) => {
    for (const count of [0, 1, 50, 51, 500]) expect(await pool.generateWords(count, options())).toEqual(generateWords(count, options()));
  });

  it("comes as spellings, or as spellings with pronunciations", async () => {
    for (const count of [20, 500]) {
      const words = generateWords(count, { seed: 55 });
      expect(await pool.generateStrings(count, { seed: 55 })).toEqual(words.map(spelling));
      expect(await pool.generateCompact(count, { seed: 55 })).toEqual(words.map(compact));
    }
  });

  const { morphology } = englishConfig;
  it.each<[string, LanguageConfig]>([
    ["its own spelling", cvLanguage()], ["no spelling", { ...cvLanguage(), spelling: undefined }],
    ["other affix weights", { ...englishConfig, morphology: morphology && { ...morphology, templateWeightsByRootSyllables: undefined, templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 } } }],
  ])("has the words of a config with %s", async (_, config) => {
    const own = openPool({ workers: 1, config });
    const expected = createGenerator(config).generateWords(500, { seed: 8 });
    expect(await own.generateWords(500, { seed: 8 })).toEqual(expected);
    expect(await own.generateWords(20, { seed: 8 })).toEqual(expected.slice(0, 20));
  });

  it("takes its keys from the caller's stream at once, in the order of the calls", async () => {
    const [rand, sameRand] = [createSeededRng(50), createSeededRng(50)];
    const sizes = [300, 20, 0, 5, 600, 51, 1];
    const batches = sizes.map((size) => pool.generateWords(size, { rand }));
    const expected = sizes.map((size) => generateWords(size, { rand: sameRand }));
    expect(rand()).toBe(sameRand());
    expect(await Promise.all(batches)).toEqual(expected);
  });

  it.each([-1, 1.5, 1_000_001])("cannot have %s words", async (count) => {
    await expect(pool.generateWords(count)).rejects.toThrow(new RangeError("count must be a whole number from 0 to 1000000."));
  });

  it.each([0, 1.5, NaN])("cannot come from %s workers", (workers) => {
    expect(() => createWordPool({ workers })).toThrow(new RangeError("workers must be a positive whole number."));
  });
});

describe("the workers of a pool", () => {
  it("start only for a batch worth sending, and never more than asked for", async () => {
    const workers = watchWorkers();
    const own = openPool({ workers: 2 });
    await own.generateStrings(50, { seed: 1 });
    expect(workers).toHaveLength(0);
    await Promise.all([own.generateStrings(1_000, { seed: 1 }), own.generateStrings(1_000, { seed: 2 })]);
    expect(workers).toHaveLength(2);
  });

  it("let batches take turns, so a short one need not wait for a long one", async () => {
    const own = openPool({ workers: 1 });
    const done: number[] = [];
    await Promise.all([3_000, 1_000, 200].map(async (size) => {
      expect(await own.generateStrings(size, { seed: size })).toEqual(spellings(size, size));
      done.push(size);
    }));
    expect(done).toEqual([200, 1_000, 3_000]);
  });

  it("reject a batch that they cannot make, once, and go on with the next", async () => {
    const unhandled = watchRejections();
    const { root, ...config } = cvLanguage();
    const { onsetLength } = root.generationWeights;
    // Roots of one syllable would need two consonants in front, and the language allows one.
    const own = openPool({ workers: 2, config: { ...config, root: { ...root, generationWeights: { ...root.generationWeights, onsetLength: { ...onsetLength, monosyllabic: [[2, 1]] } } } } });
    await expect(own.generateWords(1_000, { seed: 1, syllableCount: 1 })).rejects.toThrow("The sounds and weights allow no root with this many syllables: 1.");
    expect(await own.generateStrings(1_000, { seed: 1, syllableCount: 2 })).toHaveLength(1_000);
    expect(unhandled).toEqual([]);
  });

  it("go on after a batch whose options cannot be sent to them", async () => {
    const own = openPool({ workers: 1 });
    const options = Object.assign({ seed: 23 }, { note: () => "not a setting" });
    await own.generateStrings(600, options).catch(() => []);
    const next = own.generateStrings(600, { seed: 23 });
    next.catch(() => []);
    expect(await Promise.race([next, new Promise((done) => { setTimeout(done, 10_000, "still waiting"); })])).toEqual(spellings(600, 23));
  });

  it("fail the batch they were making when they die, and are replaced for the next", async () => {
    const [unhandled, workers] = [watchRejections(), watchWorkers()];
    const own = openPool({ workers: 2 });
    await own.generateStrings(1_000, { seed: 1 });
    const large = own.generateWords(4_000, { seed: 23 });
    const small = own.generateStrings(40, { seed: 60 });
    void workers[0].terminate();
    await expect(large).rejects.toThrow("A word pool worker stopped with code 1.");
    expect(await small).toEqual(spellings(40, 60));
    expect(await own.generateStrings(600, { seed: 61 })).toEqual(spellings(600, 61));
    expect(unhandled).toEqual([]);
  });

  it("stop when the pool closes, which fails what they were making and what waits", async () => {
    const unhandled = watchRejections();
    const own = createWordPool({ workers: 1 });
    const batches = [own.generateStrings(2_000, { seed: 1 }), own.generateStrings(1_000, { seed: 2 })].map((batch) => expect(batch).rejects.toThrow(/closed|stopped/));
    const small = own.generateStrings(40, { seed: 62 });
    await Promise.all([own.close(), ...batches]);
    expect(await small).toEqual(spellings(40, 62));
    for (const count of [20, 600]) await expect(own.generateStrings(count)).rejects.toThrow("The word pool is closed.");
    await own.close();
    expect(unhandled).toEqual([]);
  });

  it("stop after a minute without work, and start again when there is some", async () => {
    const workers = watchWorkers();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    onTestFinished(async () => {
      vi.useRealTimers();
      await closeWordPool();
    });
    const ask = async (count: number, seed: number) => { expect(await generateWordStringsParallel(count, { seed })).toEqual(spellings(count, seed)); };
    await ask(600, 70);
    const started = workers.length;
    const stopped = workers.map((worker) => new Promise((done) => { worker.once("exit", done); }));
    vi.advanceTimersByTime(59_999);
    await ask(600, 71);
    vi.advanceTimersByTime(59_999);
    await ask(600, 72);
    expect(workers).toHaveLength(started);
    vi.advanceTimersByTime(60_000);
    await Promise.all(stopped);
    await ask(600, 73);
    expect(workers.length).toBeGreaterThan(started);
  });
});

it("the shared pool gives each format, and opens again after it was closed", async () => {
  const words = generateWords(20, { seed: 9 });
  for (let i = 0; i < 2; i++) {
    expect(await generateWordsParallel(20, { seed: 9 })).toEqual(words);
    expect(await generateCompactWordsParallel(20, { seed: 9 })).toEqual(words.map(compact));
    expect(await generateWordStringsParallel(20, { seed: 9 })).toEqual(words.map(spelling));
    await closeWordPool();
  }
});

it("a program outside the repository can use a pool under its own flags, and ends without closing it", async () => {
  const urlOf = (path: string) => JSON.stringify(pathToFileURL(resolve(import.meta.dirname, path)).href);
  const script = `
    import assert from "node:assert/strict";
    import { generateWords } from ${urlOf("index.ts")};
    import { createWordPool } from ${urlOf("parallel.ts")};
    const words = await createWordPool({ workers: 2 }).generateStrings(600, { seed: 17 });
    assert.deepEqual(words, generateWords(600, { seed: 17 }).map(({ written }) => written.clean));
    console.log("done");
  `;
  const loader = pathToFileURL(resolve(import.meta.dirname, "../node_modules/tsx/dist/loader.mjs")).href;
  const flags = ["--max-old-space-size=4096", "--no-experimental-detect-module", "--import", loader, "--input-type=module", "-e", script];
  // An idle worker that held the program open would stop only after a minute.
  const { stdout } = await promisify(execFile)(process.execPath, flags, { cwd: tmpdir(), env: { ...process.env, TSX_DISABLE_CACHE: "1" }, timeout: 45_000 });
  expect(stdout).toBe("done\n");
});
