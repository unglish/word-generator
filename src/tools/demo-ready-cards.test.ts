import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as cardMakers from "../../demo/cards.js";
import * as sentences from "../../demo/wordList.js";
import { injectReadyCards, makeReadyCards } from "../../scripts/inject-ready-cards.js";
import * as generator from "../index.js";

const html = readFileSync(new URL("../../demo/index.html", import.meta.url), "utf8");
const CARDS = ["single-written", "single-ipa", "haiku-written", "haiku-ipa", "slogan-text", "sentence-text", "paragraph-text", "paragraph-stats"];
const ready = makeReadyCards(generator, { singles: 2, slogans: 2, sets: 2 });

/** The scripts of the home page, running on a stand-in document. */
function openPage({ readyCards = undefined as object | undefined, affixes = true, loadSentences = () => Promise.resolve(sentences) } = {}) {
  const source = readyCards ? injectReadyCards(html, readyCards) : html;
  const between = (start: string) => source.split(start)[1].split("</script>")[0];

  const makeElement = (id = "") => {
    const listeners: ((event: object) => void)[] = [];
    return {
      id, listeners, textContent: "", checked: affixes,
      addEventListener: (_: string, listener: () => void) => { listeners.push(listener); },
      replaceChildren(...children: { textContent: string }[]) { this.textContent = children.map(c => c.textContent).join("\n"); },
    };
  };
  const elements = new Map<string, ReturnType<typeof makeElement>>();
  const element = (id: string) => {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    return elements.get(id)!;
  };
  element("ready-cards").textContent = between("id=\"ready-cards\">");

  const frames: (() => void)[] = [];
  const timers: (() => void)[] = [];
  const makers = Object.fromEntries(Object.entries(cardMakers).map(([name, make]) => [name, vi.fn(make as () => unknown)]));
  const scope = {
    ...makers, generator, loadSentences,
    unglish: generator.default,
    realWords: [],
    document: { getElementById: element, createElement: () => makeElement(), querySelectorAll: () => [] },
    window: {},
    requestAnimationFrame: (run: () => void) => frames.push(run),
    setTimeout: (run: (...args: unknown[]) => void, _: number, ...args: unknown[]) => timers.push(() => run(...args)),
  };
  const pageCode = between("<script type=\"module\">")
    .replace(/^\s*import .*;$/gm, "")
    .replace("import('./wordList.js')", "loadSentences()");
  const start = new Function(...Object.keys(scope), `${between("<script>")}\nreturn () => {${pageCode}};`)(...Object.values(scope)) as () => void;

  return {
    start,
    paint: () => frames.splice(0).forEach(run => run()),
    loadCards: () => timers.splice(0).forEach(run => run()),
    press(id: string) {
      for (const at of [element(id), element("content-text")]) at.listeners.forEach(listener => listener({ target: element(id) }));
    },
    texts: () => Object.fromEntries(CARDS.map(id => [id, element(id).textContent])),
    switchAffixes: (on: boolean) => { element("morph-toggle").checked = on; },
    made: () => Object.fromEntries(Object.entries(makers).map(([name, make]) => [name, make.mock.calls.length])),
  };
}
type Page = ReturnType<typeof openPage>;

const seedRandom = (seed: number) => vi.spyOn(Math, "random").mockImplementation(generator.createSeededRng(seed));
const run = (page: Page) => { page.start(); page.paint(); page.loadCards(); };
const makesAll = (page: Page) => vi.waitFor(() => expect(page.made()).toEqual({
  singleCard: 1, sloganCard: 1, wordListOptions: 1, haikuCard: 1, sentenceCard: 1, paragraphCard: 1,
}), { timeout: 30_000 });

afterEach(() => { vi.restoreAllMocks(); });

describe("ready-made cards", () => {
  it.each([0, 1])("say what the page's own code makes from the same random numbers (seed %i)", async seed => {
    const { singles, slogans, sets } = ready;
    const shown = openPage({ readyCards: { singles: [singles[seed]], slogans: [slogans[seed]], sets: [sets[seed]] } }).texts();
    expect(Object.values(shown)).not.toContain("");

    const live = openPage();
    expect(new Set(Object.values(live.texts()))).toEqual(new Set([""]));
    live.start();
    seedRandom(seed);
    live.paint();
    seedRandom(seed);
    live.press("refresh-slogan");
    seedRandom(seed);
    live.loadCards();
    await vi.waitFor(() => expect(live.texts()["paragraph-stats"]).not.toBe(""), { timeout: 30_000 });
    expect(live.texts()).toEqual(shown);
  });

  it("leave out words that look rude", () => {
    const words = ["wug", "agroshities", "Poof", "blick", "sod", "tulver"];
    const generateWord = () => ({ written: { clean: words[drawn++ % words.length] }, pronunciation: "" });
    let drawn = 0;
    const { singles, slogans } = makeReadyCards({ ...generator, generateWord }, { singles: 3, slogans: 3, sets: 0 });
    expect(singles.map(({ written }) => written)).toEqual(["wug", "blick", "tulver"]);
    expect(slogans.map(slogan => words.filter(word => slogan.includes(word)))).toEqual([["wug"], ["blick"], ["tulver"]]);
  });

  it("stay when the page's code starts, and an early press is done once", async () => {
    const page = openPage({ readyCards: ready });
    const before = page.texts();
    for (let i = 0; i < 5; i++) {
      page.press("refresh-single");
      page.press("refresh-haiku");
    }
    expect(page.texts()).toEqual(before);

    run(page);
    await vi.waitFor(() => expect(page.made().haikuCard).toBe(1), { timeout: 30_000 });
    expect(page.made()).toEqual({ singleCard: 1, sloganCard: 0, wordListOptions: 1, haikuCard: 1, sentenceCard: 0, paragraphCard: 0 });
    const after = page.texts();
    expect(CARDS.filter(id => after[id] !== before[id])).toEqual(["single-written", "single-ipa", "haiku-written", "haiku-ipa"]);

    page.press("refresh-haiku");
    page.press("refresh-sentence");
    expect(page.made()).toMatchObject({ haikuCard: 2, sentenceCard: 1 });
  });

  it("are not shown when the browser remembers that affixes are off", async () => {
    const page = openPage({ readyCards: ready, affixes: false });
    expect(new Set(Object.values(page.texts()))).toEqual(new Set([""]));
    run(page);
    await makesAll(page);
  });

  it("go when affixes are off by the time the page's code starts", async () => {
    const page = openPage({ readyCards: ready });
    page.switchAffixes(false);
    run(page);
    await makesAll(page);
  });

  it("stay when the code for the sentences does not load, and a press says so", async () => {
    const page = openPage({ readyCards: ready, loadSentences: () => Promise.reject(new Error("offline")) });
    const before = page.texts();
    page.press("refresh-sentence");
    run(page);
    await vi.waitFor(() => expect(page.texts()["sentence-text"]).toMatch(/^This did not load/));
    expect(page.texts()).toEqual({ ...before, "sentence-text": page.texts()["sentence-text"] });
  });
});
