import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { build as bundle } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";

import { countInWorkers, defaultSettings, loadReadyFile, readyTotals, workersFor } from "../../demo/statsRun.js";
import { countWords } from "../../scripts/build-demo-stats.mjs";
import { generateWord } from "../index.js";

const file = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const workerSource = readFileSync(file("demo/statsWorker.js"), "utf8");
const THREE_BATCHES = 10_500;
const traced = { ...defaultSettings, count: THREE_BATCHES, diagnostics: { enabled: true, traceSamplePercent: 30 } };

type Totals = Record<string, Record<string, number>>;

/** Stands in for the browser's Worker and runs the real `statsWorker.js`. Batches wait in `queue`. */
class FakeWorker {
  static started: FakeWorker[] = [];
  static queue: (() => void)[] = [];
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  stopped = false;
  private readonly scope: { onmessage?: (event: { data: unknown }) => void };

  constructor() {
    FakeWorker.started.push(this);
    const reply = (data: unknown) => this.onmessage?.({ data: structuredClone(data) });
    this.scope = { importScripts: () => {}, self: { unglish: { generateWord } }, postMessage: reply } as object;
    runInNewContext(workerSource, this.scope);
  }

  postMessage(data: unknown) {
    FakeWorker.queue.push(() => this.scope.onmessage?.({ data }));
  }

  terminate() {
    this.stopped = true;
  }
}

/** Starts a run and records what it calls. */
function start(workerCount: number, settings = traced) {
  vi.stubGlobal("Worker", FakeWorker);
  FakeWorker.started = [];
  FakeWorker.queue = [];
  const calls: { progress: number[]; totals: Totals[]; failures: number } = { progress: [], totals: [], failures: 0 };
  const stop = countInWorkers({
    settings,
    workerCount,
    onProgress: (done: number) => { calls.progress.push(done); },
    onDone: (totals: Totals) => { calls.totals.push(totals); },
    onFail: () => { calls.failures++; },
  });
  return { calls, stop };
}

/** Lets every batch finish, the one sent last first. */
function finishNewestFirst() {
  while (FakeWorker.queue.length) FakeWorker.queue.pop()?.();
}

/** The counts of one pass over all the words, with the keys in the order they first appear. */
function countInOnePass({ count, seedStart, morphology, diagnostics }: typeof defaultSettings): Totals {
  const totals: Totals = {
    letters: {}, bigrams: {}, trigrams: {}, sounds: {}, letterLengths: {}, soundLengths: {},
    traced: { words: 0 }, structuralEvents: {}, repairRules: {}, morphologyTemplates: {},
  };
  const add = (name: string, key: string | number) => { totals[name][key] = (totals[name][key] ?? 0) + 1; };
  for (let i = 0; i < count; i++) {
    const word = generateWord({ seed: seedStart + i, morphology, trace: diagnostics.enabled && i % 3 === 0 });
    const letters = [...word.written.clean];
    add("letterLengths", letters.length);
    letters.forEach((letter, at) => {
      add("letters", letter);
      if (at >= 1) add("bigrams", letters.slice(at - 1, at + 1).join(""));
      if (at >= 2) add("trigrams", letters.slice(at - 2, at + 1).join(""));
    });
    const sounds = word.syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
    add("soundLengths", sounds.length);
    sounds.forEach(({ sound }) => { add("sounds", sound); });
    if (!word.trace) continue;
    add("traced", "words");
    word.trace.structural.forEach(({ event }) => { add("structuralEvents", event); });
    word.trace.repairs.forEach(({ rule }) => { add("repairRules", rule); });
    if (word.trace.morphology) add("morphologyTemplates", word.trace.morphology.template);
  }
  return totals;
}

/** Key order decides how ties sort in the charts, so compare it too. */
const inOrder = (totals: Totals) => Object.entries(totals).map(([name, counts]) => [name, Object.entries(counts)]);

afterEach(() => { vi.unstubAllGlobals(); });

describe("the Stats tab's word counts", () => {
  it.each([
    { workerCount: 1, morphology: true },
    { workerCount: 3, morphology: false },
  ])("match one pass over the words, ties included: $workerCount workers, affixes $morphology", ({ workerCount, morphology }) => {
    const settings = { ...traced, morphology };
    const { calls } = start(workerCount, settings);
    expect(FakeWorker.started).toHaveLength(workerCount);
    finishNewestFirst();

    expect(calls.totals).toHaveLength(1);
    expect(inOrder(calls.totals[0])).toEqual(inOrder(countInOnePass(settings)));
    expect(calls.failures).toBe(0);
    expect(FakeWorker.started.every(worker => worker.stopped)).toBe(true);
  });

  it("report a fault once and stop every worker", () => {
    const { calls } = start(3);
    FakeWorker.started[1].onerror?.();
    FakeWorker.started[2].onerror?.();
    FakeWorker.queue.pop()?.();

    expect(calls).toEqual({ progress: [], totals: [], failures: 1 });
    expect(FakeWorker.started.every(worker => worker.stopped)).toBe(true);
  });

  it("say nothing more after the run is stopped", () => {
    const { calls, stop } = start(2);
    FakeWorker.queue.shift()?.();
    stop();
    FakeWorker.queue.pop()?.();
    FakeWorker.started[0].onerror?.();

    expect(calls).toEqual({ progress: [5000], totals: [], failures: 0 });
  });

  it("start no more workers than there are batches", () => {
    start(4, { ...traced, count: 3000 });
    expect(FakeWorker.started).toHaveLength(1);
  });

  it("use half the cores, from one worker to four, and fewer when memory is short", () => {
    const cores = [undefined, 1, 2, 4, 6, 8, 32];
    expect(cores.map(hardwareConcurrency => workersFor({ hardwareConcurrency }))).toEqual([1, 1, 1, 2, 3, 4, 4]);
    const memory = [0.5, 2, 3, 4, 8, 32];
    expect(memory.map(deviceMemory => workersFor({ hardwareConcurrency: 8, deviceMemory }))).toEqual([1, 1, 1, 2, 4, 4]);
  });
});

describe("the ready-made counts", () => {
  const build = "build abc1234 • 2026-01-01 00:00:00 UTC";
  const totals = { letters: { a: 1 } };
  const ready = { build, settings: defaultSettings, totals };

  it("match one pass over the words", async () => {
    const folder = mkdtempSync(join(tmpdir(), "unglish-stats-"));
    try {
      copyFileSync(file("demo/statsWorker.js"), join(folder, "statsWorker.js"));
      await bundle({
        configFile: false,
        logLevel: "error",
        build: {
          outDir: folder,
          emptyOutDir: false,
          rollupOptions: { input: file("src/worker-entry.js"), output: { entryFileNames: "unglish-worker.js" } },
        },
      });
      const settings = { ...defaultSettings, count: 6000 };
      const counted = await countWords(pathToFileURL(join(folder, "/")), settings, 2);
      expect(inOrder(JSON.parse(JSON.stringify(counted)))).toEqual(inOrder(countInOnePass(settings)));
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  it("use the settings the tab opens with", () => {
    const page = readFileSync(file("demo/index.html"), "utf8");
    const input = (id: string) => page.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0] ?? "";
    const value = (id: string) => Number(input(id).match(/ value="(\d+)"/)?.[1]);

    expect(defaultSettings).toEqual({
      count: value("stats-sample-size"),
      seedStart: value("stats-seed-start"),
      morphology: input("morph-toggle").includes(" checked"),
      diagnostics: { enabled: input("stats-enable-diagnostics").includes(" checked"), traceSamplePercent: value("stats-trace-sample") },
    });
  });

  it("are used for the same build and settings, in any order", () => {
    const { diagnostics, ...rest } = defaultSettings;
    expect(readyTotals(ready, build, { diagnostics, ...rest })).toBe(totals);
  });

  it.each([
    ["the count", { ...defaultSettings, count: 3000 }],
    ["the seed", { ...defaultSettings, seedStart: 43 }],
    ["no seed", { ...defaultSettings, seedStart: null }],
    ["the affix switch", { ...defaultSettings, morphology: false }],
    ["diagnostics", { ...defaultSettings, diagnostics: { enabled: true, traceSamplePercent: 10 } }],
    ["a setting the file does not have", { ...defaultSettings, dialect: "british" }],
  ])("are refused when %s differs", (_name, settings) => {
    expect(readyTotals(ready, build, settings)).toBeUndefined();
  });

  it("are refused from another build, or when they are not a ready-made file", () => {
    for (const other of [{ ...ready, build: "build 0000000 • 2026-01-01 00:00:00 UTC" }, { totals }, null, undefined, "text"]) {
      expect(readyTotals(other, build, defaultSettings)).toBeUndefined();
    }
  });

  it.each([
    ["a missing file", () => Promise.resolve(new Response("<h1>404</h1>", { status: 404 }))],
    ["a file cut off halfway", () => Promise.resolve(new Response(JSON.stringify(ready).slice(0, 80)))],
    ["no connection", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("are left out after %s", async (_name, respond) => {
    vi.stubGlobal("fetch", respond);
    expect(await loadReadyFile(build)).toBeUndefined();
  });
});
