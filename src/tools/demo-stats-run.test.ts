import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build as bundle } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";

import { countInWorkers, defaultSettings, loadReadyFile, readyFiles, readyTotals, workersFor } from "../../demo/statsRun.js";
import { writeReadyFiles } from "../../scripts/build-demo-stats.mjs";
import { generateWord } from "../index.js";
import type { Word, WordGenerationOptions } from "../types.js";

const file = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const workerSource = readFileSync(file("demo/statsWorker.js"), "utf8");
const THREE_BATCHES = 10_500;
const traced = { ...defaultSettings, count: THREE_BATCHES, diagnostics: { enabled: true, traceSamplePercent: 30 } };
const withoutAffixes = { ...defaultSettings, morphology: false };
const build = "build abc1234 • 2026-01-01 00:00:00 UTC";

/** Gives ten seeds in a row the same word, and makes it once: counting is under test here, not making 10,500 words. */
const made = new Map<string, Word>();
const generateFew = ({ seed, morphology, trace }: WordGenerationOptions = {}): Word => {
  const few = { seed: Math.floor(seed! / 10), morphology, trace: true };
  const key = JSON.stringify(few);
  const word = made.get(key) ?? generateWord(few);
  made.set(key, word);
  return trace ? word : { ...word, trace: undefined };
};

type Totals = Record<string, Record<string, number>>;

/** Stands in for the browser's Worker and runs the real `statsWorker.js`. Batches wait in `queue`. */
class FakeWorker {
  static started: FakeWorker[] = [];
  static queue: (() => void)[] = [];
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  stopped = false;
  private readonly receive: (event: { data: unknown }) => void;

  constructor() {
    FakeWorker.started.push(this);
    const reply = (data: unknown) => this.onmessage?.({ data: structuredClone(data) });
    const scope = { importScripts: () => {}, self: { unglish: { generateWord: generateFew } }, postMessage: reply };
    // In a context of its own, each call of the worker's functions would be slow.
    this.receive = new Function(...Object.keys(scope), `let onmessage; ${workerSource}; return onmessage;`)(...Object.values(scope)) as typeof this.receive;
  }

  postMessage(data: unknown) {
    FakeWorker.queue.push(() => this.receive({ data }));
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
function countInOnePass({ count, seedStart, morphology, diagnostics }: typeof defaultSettings, generate = generateWord): Totals {
  const totals: Totals = {
    letters: {}, bigrams: {}, trigrams: {}, sounds: {}, letterLengths: {}, soundLengths: {},
    traced: { words: 0 }, structuralEvents: {}, repairRules: {}, morphologyTemplates: {},
  };
  const add = (name: string, key: string | number) => { totals[name][key] = (totals[name][key] ?? 0) + 1; };
  for (let i = 0; i < count; i++) {
    const word = generate({ seed: seedStart + i, morphology, trace: diagnostics.enabled && i % 3 === 0 });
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

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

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
    expect(inOrder(calls.totals[0])).toEqual(inOrder(countInOnePass(settings, generateFew)));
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
  const totals = { letters: { a: 1 } };
  const ready = { build, settings: defaultSettings, totals };

  it("that the build writes match one pass over the words", async () => {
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
      writeFileSync(join(folder, "index.html"), "<script type=\"module\" crossorigin src=\"./assets/main-1a2b3c4d.js\"></script>");
      mkdirSync(join(folder, "assets"), { recursive: true });
      writeFileSync(join(folder, "assets/main-1a2b3c4d.js"), `const BUILD_INFO = "${build}";`);
      vi.spyOn(console, "log").mockImplementation(() => {});
      const count = 1000; // The tests above cover more than one batch, and each real thread takes a second to get going.
      await writeReadyFiles(pathToFileURL(join(folder, "/")), 2, count);
      vi.stubGlobal("fetch", async (url: string) => new Response(readFileSync(join(folder, url.split("?")[0]))));
      for (const morphology of [true, false]) {
        const opened = { ...defaultSettings, morphology };
        const settings = { ...opened, count };
        const counted = readyTotals(await loadReadyFile(build, opened), build, settings);
        expect(inOrder(counted as Totals)).toEqual(inOrder(countInOnePass(settings)));
      }
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  it("are used for the same build and settings, in any order", () => {
    const { diagnostics, ...rest } = defaultSettings;
    expect(readyTotals(ready, build, { diagnostics, ...rest })).toBe(totals);
  });

  it.each([
    ["the count", { ...defaultSettings, count: 3000 }],
    ["the seed", { ...defaultSettings, seedStart: 43 }],
    ["no seed", { ...defaultSettings, seedStart: null }],
    ["the affix switch", withoutAffixes],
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
    const fetched = vi.fn(respond);
    vi.stubGlobal("fetch", fetched);
    expect(await loadReadyFile(build, defaultSettings)).toBeUndefined();
    expect(await loadReadyFile(build, withoutAffixes)).toBeUndefined();
    expect(fetched).toHaveBeenCalledTimes(2);
  });
});

/** The page's own code for the Stats tab, on stand-in elements that start as the page's tags say. */
function loadStatsTab() {
  const html = readFileSync(file("demo/index.html"), "utf8");
  const makeElement = (id: string) => {
    const tag = html.match(new RegExp(`<[^>]* id="${id}"[^>]*>`))?.[0] ?? "";
    return {
      value: tag.match(/ value="([^"]*)"/)?.[1] ?? "", checked: tag.includes(" checked"),
      textContent: "", innerHTML: "", querySelectorAll: () => [],
      act: () => {}, addEventListener(_: string, listener: () => void) { this.act = listener; },
      shown: false, classList: { contains: () => elements.get(id)!.shown },
    };
  };
  const elements = new Map<string, ReturnType<typeof makeElement>>();
  const $ = (id: string) => {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    return elements.get(id)!;
  };

  const asked: string[] = [];
  vi.stubGlobal("fetch", (url: string) => {
    const name = url.split("?")[0];
    asked.push(name);
    const totals = { letters: { a: 1 }, bigrams: {}, trigrams: {}, sounds: {}, letterLengths: {}, soundLengths: {} };
    return Promise.resolve(new Response(JSON.stringify({ build, settings: readyFiles[name as keyof typeof readyFiles], totals })));
  });
  const stopped = vi.fn();
  const madeLive = vi.fn(() => stopped);
  const scope = {
    $, loadReadyFile, readyTotals, workersFor,
    BUILD_INFO: build,
    countInWorkers: madeLive,
    morphToggle: $("morph-toggle"),
    useMorph: () => $("morph-toggle").checked,
    document: {
      createElement: () => ({ remove: () => {} }),
      head: { append: (script: { onload: () => void }) => script.onload() },
      querySelectorAll: () => [],
    },
  };
  const code = html.split("// ===== STATS TAB =====")[1].split("// ===== DEBUG TAB =====")[0];
  const page = new Function(...Object.keys(scope), `${readFileSync(file("demo/cmuBaselines.js"), "utf8")}
    ${code}
    return { runStats, initStats };`)(...Object.values(scope)) as { runStats: (options: { live: boolean }) => Promise<void>; initStats: () => void };
  return {
    $, asked, madeLive, stopped,
    open: () => page.runStats({ live: false }),
    refresh: () => page.runStats({ live: true }),
    show(shown: boolean) {
      $("content-stats").shown = shown;
      if (shown) page.initStats();
    },
    switchAffixes() {
      $("morph-toggle").checked = !$("morph-toggle").checked;
      $("morph-toggle").act();
    },
  };
}

describe("the Stats tab", () => {
  const BUILT = "200,000 words generated when this page was built.";

  it("opens with the build's counts for the settings in the page", async () => {
    const tab = loadStatsTab();
    await tab.open();
    expect(tab.asked).toEqual(["statsReady.json"]);
    expect(tab.$("stats-status").textContent).toBe(BUILT);
  });

  it("opens with the build's counts without affixes when those are switched off", async () => {
    const tab = loadStatsTab();
    tab.$("morph-toggle").checked = false;
    await tab.open();
    expect(tab.asked).toEqual(["statsReadyNoAffixes.json"]);
    expect(tab.$("stats-status").textContent).toBe(BUILT);
  });

  it("makes the words live when affixes are switched off while the counts load", async () => {
    const tab = loadStatsTab();
    const opened = tab.open();
    tab.$("morph-toggle").checked = false;
    await opened;
    expect(tab.asked).toEqual(["statsReady.json"]);
    expect(tab.madeLive).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ settings: withoutAffixes }));
  });

  it("follows the affix switch while it is open, and when it opens again", async () => {
    const tab = loadStatsTab();
    const rightCounts = async (...files: string[]) => {
      await vi.waitFor(() => expect(tab.$("stats-status").textContent).toBe(BUILT));
      expect(tab.asked.splice(0)).toEqual(files);
      tab.$("stats-status").textContent = "";
    };
    tab.show(true);
    await rightCounts("statsReady.json");
    tab.switchAffixes();
    await rightCounts("statsReadyNoAffixes.json");
    // A quick second and third press: only the last one counts.
    tab.switchAffixes();
    tab.switchAffixes();
    await rightCounts("statsReady.json", "statsReadyNoAffixes.json");
    tab.show(false);
    tab.switchAffixes();
    expect(tab.asked).toEqual([]);
    tab.show(true);
    await rightCounts("statsReady.json");
    expect(tab.madeLive).not.toHaveBeenCalled();
  });

  it("stops a live run when the affix switch changes", async () => {
    const tab = loadStatsTab();
    tab.$("content-stats").shown = true;
    await tab.refresh();
    expect(tab.stopped).not.toHaveBeenCalled();
    tab.switchAffixes();
    expect(tab.stopped).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(tab.$("stats-status").textContent).toBe(BUILT));
  });

  it("stops a live run when the affix switch changes while another tab is shown", async () => {
    const tab = loadStatsTab();
    tab.$("content-stats").shown = true;
    await tab.refresh();
    tab.show(false);
    tab.switchAffixes();
    expect(tab.stopped).toHaveBeenCalledOnce();
    expect(tab.asked).toEqual([]);
  });

  it.each([true, false])("downloads no counts when another setting differs, affixes %s", async morphology => {
    const tab = loadStatsTab();
    tab.$("morph-toggle").checked = morphology;
    tab.$("stats-seed-start").value = "43";
    await tab.open();
    expect(tab.asked).toEqual([]);
    expect(tab.madeLive).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ settings: { ...defaultSettings, morphology, seedStart: 43 } }));
  });
});
