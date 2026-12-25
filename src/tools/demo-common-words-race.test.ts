import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const demo = (file: string) => readFileSync(new URL(`../../demo/${file}`, import.meta.url), "utf8");
const html = demo("index.html");
const workerCode = demo("commonWordsWorker.js");
/** The home page's own code for its tabs and for the race. */
const pageCode = [
  /\/\/ --- Tab switching ---[\s\S]*?\n {12}\}\);\n/,
  /\/\/ Common words race:[\s\S]*?(?=\/\/ "Pick the Real Word" game)/,
].map(part => html.match(part)![0]).join("\n");

const DRAW_MS = 4;
const AWAY_MS = 15_000;

/** Stands in for the browser's Worker and runs the real `commonWordsWorker.js`. The test chooses what it draws. */
class FakeWorker {
  static all: FakeWorker[] = [];
  static get running() { return FakeWorker.all.filter(worker => !worker.ended); }
  static get draws() { return FakeWorker.all.reduce((sum, worker) => sum + worker.draws, 0); }

  onmessage?: (event: { data: unknown }) => void;
  onerror?: (event: { message?: string }) => void;
  ended = false;
  draws = 0;
  wanted = new Set<string>();
  private readonly inbox: unknown[] = [];
  private readonly words: string[] = [];
  private nextSlice?: () => void;
  private readonly scope: { onmessage?: (event: { data: unknown }) => void };

  constructor() {
    FakeWorker.all.push(this);
    const createWordSearch = (words: Set<string>) => {
      const wanted = this.wanted = new Set(words);
      return () => {
        this.draws++;
        const word = this.words.shift();
        return word && wanted.has(word) ? word : undefined;
      };
    };
    this.scope = {
      importScripts: () => {},
      performance: { now: () => this.draws * DRAW_MS },
      setTimeout: (slice: () => void) => { this.nextSlice = slice; },
      postMessage: (data: unknown) => { this.onmessage?.({ data }); },
      self: { createWordSearch },
    } as object;
  }

  postMessage(data: unknown) {
    this.inbox.push(data);
  }

  terminate() {
    this.ended = true;
  }

  /** Reads the page's messages and draws for one slice of time: these words first, then words that do not count. */
  draw(...words: string[]) {
    if (!this.scope.onmessage) runInNewContext(workerCode, this.scope); // Only now: the page's own script runs first.
    this.words.push(...words);
    do {
      const slice = this.nextSlice;
      this.nextSlice = undefined;
      for (const data of this.inbox.splice(0)) this.scope.onmessage?.({ data });
      slice?.();
    } while (this.words.length);
  }
}

class FakeElement {
  textContent = "";
  disabled = false;
  readonly classes = new Set<string>();
  readonly classList = {
    add: (name: string) => { this.classes.add(name); },
    remove: (name: string) => { this.classes.delete(name); },
  };
  private readonly listeners: (() => void)[] = [];

  constructor(private readonly page: Map<string, FakeElement>, readonly dataset = { tab: "" }) {}

  /** As in a browser, the elements in the markup are new ones. */
  set innerHTML(markup: string) {
    for (const [, id] of markup.matchAll(/ id="([^"]+)"/g)) this.page.set(id, new FakeElement(this.page));
  }

  addEventListener(_: string, listener: () => void) {
    this.listeners.push(listener);
  }

  click() {
    if (!this.disabled) this.listeners.forEach(listener => listener.call(this));
  }
}

/** The home page on a device with four cores, so its race has three workers. */
function openPage() {
  const elements = new Map<string, FakeElement>();
  const $ = (id: string) => elements.get(id) ?? elements.set(id, new FakeElement(elements)).get(id)!;
  const tabs = ["text", "lexicon", "stats", "debug"].map(name => new FakeElement(elements, { tab: `content-${name}` }));
  const scope = {
    $,
    document: {
      getElementById: $,
      querySelectorAll: (selector: string) =>
        selector === ".tab-bar button" ? tabs : tabs.map(({ dataset }) => $(dataset.tab)),
    },
    navigator: { hardwareConcurrency: 4 },
    Worker: FakeWorker,
    initLexicon: () => {}, initStats: () => {}, initDebug: () => {},
  };
  new Function(...Object.keys(scope), pageCode)(...Object.values(scope));
  return {
    show: (tab: string) => { tabs.find(({ dataset }) => dataset.tab === `content-${tab}`)?.click(); },
    press: (id: string) => { $(id).click(); },
    status: () => $("cw-status").textContent,
    enabled: () => ["cw-start", "cw-stop"].filter(id => !$(id).disabled),
    marked: () => [...elements].filter(([, { classes }]) => classes.has("found")).map(([id]) => id.replace("cw-", "")),
  };
}
type Page = ReturnType<typeof openPage>;

const wait = (ms: number) => { vi.advanceTimersByTime(ms); };

/** A race that has run for one second and found three words. */
function openRace() {
  const page = openPage();
  page.show("lexicon");
  page.press("cw-start");
  wait(1000);
  FakeWorker.running.forEach((worker, i) => worker.draw(["the", "be", "to"][i]));
  return page;
}

const running = (found: number, seconds: string) =>
  `${found}/100 found · ${FakeWorker.draws.toLocaleString()} draws · ${seconds}s · 3 workers`;

beforeEach(() => {
  FakeWorker.all = [];
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});
afterEach(() => { vi.useRealTimers(); });

describe("the common words race", () => {
  it("rests while other tabs are shown, and carries on when the visitor is back", () => {
    const page = openRace();
    const found = ["the", "be", "to"];
    expect(page.status()).toBe(running(3, "1.0"));

    for (const [i, word] of ["of", "and", "a", "in", "that"].entries()) {
      const status = page.status();
      const { length } = FakeWorker.all;
      for (const tab of ["text", "stats", "debug"]) {
        page.show(tab);
        wait(AWAY_MS);
        expect(FakeWorker.running).toEqual([]);
      }
      expect(FakeWorker.all).toHaveLength(length);

      page.show("lexicon");
      const workers = FakeWorker.running;
      expect(workers).toHaveLength(3);
      expect(page.status()).toBe(status);
      expect(page.enabled()).toEqual(["cw-stop"]);

      wait(500);
      // A fresh worker can draw a found word again before it reads that the race has it.
      workers.forEach(worker => worker.draw("the"));
      workers[0].draw(word);
      found.push(word);
      expect(page.status()).toBe(running(found.length, (1.5 + i / 2).toFixed(1)));
      expect(page.marked().sort()).toEqual([...found].sort());

      workers.forEach(worker => worker.draw());
      expect(workers.map(({ wanted }) => wanted.size)).toEqual(Array(3).fill(100 - found.length));
    }
  });

  it("goes on with the same workers through quick looks at another tab", () => {
    const page = openRace();
    const workers = FakeWorker.running;
    for (let i = 0; i < 10; i++) {
      page.show("text");
      wait(100);
      page.show("lexicon");
      wait(100);
    }
    wait(1000);
    workers.forEach(worker => worker.draw());

    expect(FakeWorker.all).toEqual(workers);
    expect(FakeWorker.running).toEqual(workers);
    expect(page.status()).toBe(running(3, "4.0"));
  });

  it.each([
    ["stopped", /^4\/100 found .* · stopped$/, (page: Page) => page.press("cw-stop")],
    ["finished", /^All 100 found in [\d,]+ draws \(1\.5s, 3 workers\)$/, () => FakeWorker.running[0].draw(...FakeWorker.running[0].wanted)],
    ["failed", /^The race stopped: a worker failed to load$/, () => FakeWorker.running[0].onerror?.({})],
  ])("stays %s when the visitor leaves and comes back", (_, status, end) => {
    const page = openRace();
    page.show("text");
    wait(AWAY_MS);
    page.show("lexicon");
    wait(500);
    FakeWorker.running[0].draw("of");
    end(page);

    page.show("text");
    wait(AWAY_MS);
    page.show("lexicon");
    expect(page.status()).toMatch(status);
    expect(FakeWorker.running).toEqual([]);
    expect(page.enabled()).toEqual(["cw-start"]);
  });
});
