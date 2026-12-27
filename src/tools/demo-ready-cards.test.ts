import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as cardMakers from "../../demo/cards.js";
import * as sentences from "../../demo/wordList.js";
import { injectReadyCards, makeReadyCards } from "../../scripts/inject-ready-cards.js";
import * as generator from "../index.js";

const html = readFileSync(new URL("../../demo/index.html", import.meta.url), "utf8");
const CARDS = ["single-written", "single-ipa", "haiku-written", "haiku-ipa", "slogan-text", "sentence-text", "paragraph-text", "paragraph-stats"];
const TEXTS = { single: "single-written", slogan: "slogan-text", haiku: "haiku-written", sentence: "sentence-text", paragraph: "paragraph-text" };
const NAMES = Object.keys(TEXTS) as (keyof typeof TEXTS)[];
const NOT_LOADED = /^This page did not load completely/;
const ready = makeReadyCards(generator, { singles: 2, slogans: 2, sets: 2 });

/** The scripts of the home page, running on a stand-in document. */
function openPage({ readyCards = undefined as typeof ready | undefined, affixes = true, visit = "navigate", loadSentences = () => Promise.resolve(sentences) } = {}) {
  const source = readyCards ? injectReadyCards(html, readyCards) : html;
  const between = (start: string) => source.split(start)[1].split("</script>")[0];

  const makeElement = (id = "", tab = "") => {
    const listeners: (() => void)[] = [];
    const element = {
      id, listeners, checked: affixes, disabled: false, active: false, dataset: { tab },
      textContent: source.match(new RegExp(`id="${id}"[^>]*>([^<]*)<`))?.[1] ?? "",
      classList: { toggle: (_: string, on: boolean) => { element.active = on; }, contains: () => element.active },
      addEventListener: (_: string, listener: () => void) => { listeners.push(listener); },
      replaceChildren: (...children: { textContent: string }[]) => { element.textContent = children.map(c => c.textContent).join("\n"); },
    };
    return element;
  };
  const elements = new Map<string, ReturnType<typeof makeElement>>();
  const element = (id: string) => {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    return elements.get(id)!;
  };
  const buttons = [...source.matchAll(/data-tab="(.+?)"/g)].map(([, tab]) => makeElement("", tab));
  const panes = [...source.matchAll(/id="(.+?)" class="tab-content/g)].map(([, id]) => element(id));
  const lists = new Map([[".tab-bar button", buttons], [".tab-content", panes]]);

  const parsed: (() => void)[] = [];
  const frames: (() => void)[] = [];
  const timers: (() => void)[] = [];
  const loadReadyFile = vi.fn(() => new Promise(() => {}));
  const makers = Object.fromEntries(Object.entries(cardMakers).map(([name, make]) => [name, vi.fn(make as () => unknown)]));
  const scope = {
    ...makers, generator, loadSentences, loadReadyFile,
    unglish: generator.default,
    realWords: [],
    document: {
      getElementById: element,
      createElement: () => makeElement(),
      querySelectorAll: (selector: string) => lists.get(selector) ?? [],
      head: { append: () => {} },
    },
    window: {},
    performance: { getEntriesByType: () => [{ type: visit }] },
    addEventListener: (_: string, run: () => void) => parsed.push(run),
    requestAnimationFrame: (run: () => void) => frames.push(run),
    setTimeout: (run: () => void) => timers.push(run),
  };
  const pageCode = between("<script type=\"module\">")
    .replace(/^\s*import .*;$/gm, "")
    .replace("import('./wordList.js')", "loadSentences()");
  const start = new Function(...Object.keys(scope), `${between("<script>")}\nreturn () => {${pageCode}};`)(...Object.values(scope)) as () => void;

  const text = (id: string) => String(element(id).textContent);
  const click = (target: ReturnType<typeof makeElement>) => target.listeners.forEach(listener => listener());
  return {
    start,
    parsed: () => parsed.forEach(run => run()),
    paint: () => frames.splice(0).forEach(run => run()),
    loadCards: () => timers.splice(0).forEach(run => run()),
    press: (name: string) => click(element(`refresh-${name}`)),
    text,
    texts: () => Object.fromEntries(CARDS.map(id => [id, text(id)])),
    openTab: (tab: string) => click(buttons.find(button => button.dataset.tab === tab)!),
    tab: () => [buttons, panes].map(all => all.filter(one => one.disabled || one.active).map(one => one.dataset.tab || one.id)),
    statsRuns: () => loadReadyFile.mock.calls.length,
    switchAffixes: (on: boolean) => { element("morph-toggle").checked = on; },
    pressAffixes: () => click(element("morph-toggle")),
    listSeeds: () => makers.wordListOptions.mock.results.map(({ value }) => (value as { seed: number }).seed),
    made: () => Object.fromEntries(Object.entries(makers).map(([name, make]) => [name, make.mock.calls.length])),
  };
}
type Page = ReturnType<typeof openPage>;

const seedRandom = (seed: number) => vi.spyOn(Math, "random").mockImplementation(generator.createSeededRng(seed));
const run = (page: Page) => { page.start(); page.parsed(); page.paint(); page.loadCards(); };
const makesAll = (page: Page) => vi.waitFor(() => expect(page.made()).toEqual({
  singleCard: 1, sloganCard: 1, wordListOptions: 1, haikuCard: 1, sentenceCard: 1, paragraphCard: 1,
}), { timeout: 30_000 });

afterEach(() => { vi.restoreAllMocks(); });

describe("ready-made cards", () => {
  it.each([0, 1])("say what the page's own code makes from the same random numbers (%i)", async i => {
    const { singles: [single], slogans: [slogan], sets: { [i]: set } } = ready;
    const shown = openPage({ readyCards: { singles: [single], slogans: [slogan], sets: [set] } }).texts();
    expect(Object.values(shown)).not.toContain("");

    const live = openPage();
    expect(new Set(Object.values(live.texts()))).toEqual(new Set([""]));
    live.start();
    live.paint();
    // The page picks the seed of its word list first, and here it picks the ready-made one.
    seedRandom(set.seed).mockReturnValueOnce(set.seed / 2 ** 32);
    live.loadCards();
    await vi.waitFor(() => expect(live.texts()["paragraph-stats"]).not.toBe(""), { timeout: 30_000 });
    // The build skips some seeds.
    const pressUntil = (name: string, card: string) => {
      for (let seed = 0; seed < 20 && live.texts()[card] !== shown[card]; seed++) {
        seedRandom(seed);
        live.press(name);
      }
    };
    pressUntil("single", "single-written");
    pressUntil("slogan", "slogan-text");
    expect(live.texts()).toEqual(shown);
  });

  it("leave out real words, and words that look or sound rude", () => {
    const sound = (...sounds: string[]) => sounds.map(sound => ({ sound }));
    const bich = [{ onset: sound("b"), nucleus: sound("ɪ"), coda: sound("tʃ") }];
    // "yellow" is a real word, "Prickies" looks rude, and "bich" only sounds rude.
    const words = ["wug", "yellow", "Prickies", "blick", "bich", "tulver"];
    let drawn = 0;
    const generateWord = () => {
      const clean = words[drawn++ % words.length];
      return { written: { clean }, pronunciation: "", syllables: clean === "bich" ? bich : [] };
    };
    const { singles, slogans } = makeReadyCards({ ...generator, generateWord }, { singles: 3, slogans: 3, sets: 0 });
    expect(singles.map(({ written }) => written)).toEqual(["wug", "blick", "tulver"]);
    expect(slogans.map(slogan => words.filter(word => slogan.includes(word)))).toEqual([["wug"], ["blick"], ["tulver"]]);
  });

  it("start with a haiku, sentence and paragraph that share their words", () => {
    for (let i = 0; i < 20; i++) {
      const page = openPage({ readyCards: ready });
      const set = ready.sets.find(({ haiku }) => haiku.written === page.text("haiku-written"))!;
      expect(page.text("sentence-text")).toBe(set.sentence);
      expect(page.text("paragraph-text")).toBe(set.paragraph.texts.join("\n"));
    }
  });

  it("share their word list with the first new sentences, but not with those after the affix switch", async () => {
    const page = openPage({ readyCards: { ...ready, sets: [{ ...ready.sets[1], seed: 12345 }] } });
    run(page);
    await vi.waitFor(() => expect(page.listSeeds()).toEqual([12345]));
    page.pressAffixes();
    await vi.waitFor(() => expect(page.listSeeds()).toHaveLength(2));
    expect(page.listSeeds()[1]).not.toBe(12345);
  });

  it("are not shown to a visitor who comes back, because Chrome may still turn the switch off", () => {
    expect(new Set(Object.values(openPage({ readyCards: ready, visit: "back_forward" }).texts()))).toEqual(new Set([""]));
  });

  it("answer each press once, until the page's code can", async () => {
    const page = openPage({ readyCards: ready });
    const pressAll = () => {
      for (const name of NAMES) {
        const before = page.text(TEXTS[name]);
        page.press(name);
        expect(page.text(TEXTS[name])).not.toBe(before);
      }
    };
    page.switchAffixes(false);
    NAMES.forEach(page.press);
    page.switchAffixes(true);
    pressAll();
    pressAll();
    page.start();
    page.parsed();
    pressAll();
    page.paint();
    page.loadCards();
    await vi.waitFor(() => expect(page.made().wordListOptions).toBe(1), { interval: 1 });
    pressAll();
    expect(page.made()).toEqual({ singleCard: 1, sloganCard: 1, wordListOptions: 1, haikuCard: 0, sentenceCard: 0, paragraphCard: 0 });

    // The paragraph is the last card to get words from the finished list.
    const before = page.texts();
    await vi.waitFor(() => {
      page.press("paragraph");
      expect(page.made().paragraphCard).toBe(1);
    }, { timeout: 30_000 });
    expect(page.made()).toEqual({ singleCard: 1, sloganCard: 1, wordListOptions: 1, haikuCard: 0, sentenceCard: 0, paragraphCard: 1 });
    expect(page.texts()).toEqual({ ...before, "paragraph-text": page.text("paragraph-text"), "paragraph-stats": page.text("paragraph-stats") });
  });

  it("are not shown while the browser remembers that affixes are off, and presses wait for the page's code", async () => {
    const page = openPage({ readyCards: ready, affixes: false });
    for (let i = 0; i < 3; i++) NAMES.forEach(page.press);
    expect(new Set(Object.values(page.texts()))).toEqual(new Set([""]));
    run(page);
    await makesAll(page);
  });

  it("go when affixes are off by the time the page's code starts", async () => {
    const page = openPage({ readyCards: ready });
    NAMES.forEach(page.press);
    page.switchAffixes(false);
    run(page);
    await makesAll(page);
  });
});

describe("a tab", () => {
  it("opens at once, and the page's code fills only the open one", () => {
    const page = openPage();
    page.openTab("content-lexicon");
    page.openTab("content-stats");
    page.start();
    page.parsed();
    expect(page.tab()).toEqual([["content-stats"], ["content-loading"]]);
    expect(page.text("content-loading")).toBe("Loading...");

    page.paint();
    expect(page.tab()).toEqual([["content-stats"], ["content-stats"]]);
    expect(page.statsRuns()).toBe(1);

    page.openTab("content-text");
    expect(page.tab()).toEqual([["content-text"], ["content-text"]]);
    page.openTab("content-stats");
    expect(page.tab()).toEqual([["content-stats"], ["content-stats"]]);
    expect(page.statsRuns()).toBe(1);
    page.pressAffixes();
    expect(page.statsRuns()).toBe(2);
  });
});

describe("a failed download", () => {
  it("of the page's code is reported at the top, in the tabs and by a card with nothing else to show", () => {
    const page = openPage({ readyCards: ready });
    const before = page.texts();
    page.openTab("content-debug");
    page.parsed();
    expect(page.texts()).toEqual(before);
    expect(page.text("build-info")).toMatch(NOT_LOADED);
    expect(page.tab()).toEqual([["content-debug"], ["content-loading"]]);
    expect(page.text("content-loading")).toMatch(NOT_LOADED);

    for (const name of NAMES) {
      page.press(name);
      expect(page.text(TEXTS[name])).not.toBe(before[TEXTS[name]]);
      expect(page.text(TEXTS[name])).not.toMatch(NOT_LOADED);
    }
    page.switchAffixes(false);
    NAMES.forEach(page.press);
    for (const name of NAMES) expect(page.text(TEXTS[name])).toMatch(NOT_LOADED);
  });

  it("of the page's code is reported by every card when there are no ready-made ones", () => {
    const page = openPage();
    page.parsed();
    for (const name of NAMES) expect(page.text(TEXTS[name])).toMatch(NOT_LOADED);
  });

  it("of the code for the sentences keeps serving ready-made cards and reports the error once none apply", async () => {
    const page = openPage({ readyCards: ready, loadSentences: () => Promise.reject(new Error("offline")) });
    const before = page.texts();
    run(page);
    await vi.waitFor(() => {
      page.press("sentence");
      expect(page.text("sentence-text")).not.toBe(before["sentence-text"]);
    });
    expect(page.text("sentence-text")).not.toMatch(NOT_LOADED);
    expect(page.text("build-info")).not.toMatch(NOT_LOADED);

    // Without affixes the ready-made deck does not apply, so the next press reports the failed download.
    page.switchAffixes(false);
    await vi.waitFor(() => {
      page.press("sentence");
      expect(page.text("sentence-text")).toMatch(NOT_LOADED);
    });
    expect(page.texts()).toEqual({ ...before, "sentence-text": page.text("sentence-text") });
    expect(page.text("build-info")).not.toMatch(NOT_LOADED);
  });
});
