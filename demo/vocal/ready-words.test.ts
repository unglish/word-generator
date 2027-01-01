import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { injectReadyWords, makeReadyWords } from "../../scripts/inject-ready-words.js";
import * as generator from "../../src/index.js";

const html = readFileSync(new URL("../vocal.html", import.meta.url), "utf8");
const COUNT = 12;
const ready = makeReadyWords(generator, COUNT);
const spellings = (list: { written: string }[]) => list.map((word) => word.written).sort();
const until = (check: () => void) => vi.waitFor(check, { timeout: 10_000, interval: 2 });

/** A download that the test finishes, or breaks, when it wants to. */
function download<T>(value: T) {
  let settle!: { resolve: (value: T) => void; reject: (reason: Error) => void };
  const promise = new Promise<T>((resolve, reject) => { settle = { resolve, reject }; });
  promise.catch(() => {});
  return { promise, arrive: () => settle.resolve(value), fail: () => settle.reject(new Error("offline")) };
}

function makeElement() {
  const listeners: Record<string, () => void> = {};
  const classes = new Set<string>();
  return {
    textContent: "", value: "", checked: false, disabled: false,
    classList: {
      add(c: string) { classes.add(c); },
      remove(c: string) { classes.delete(c); },
      toggle(c: string, on?: boolean) { if (on ?? !classes.has(c)) classes.add(c); else classes.delete(c); },
      contains(c: string) { return classes.has(c); },
    },
    addEventListener(type: string, listener: () => void) { listeners[type] = listener; },
    click() { if (!this.disabled) listeners.click(); },
  };
}

/** Runs the scripts of the voice page on a stand-in document. Its voice and its generator arrive when told to. */
async function openPage({
  readyWords = ready as object | null,
  affixes = true,
  visit = "navigate",
  sound = Promise.resolve(),
  startSound = () => sound,
}: {
  readyWords?: object | null;
  affixes?: boolean;
  visit?: string;
  sound?: Promise<void>;
  startSound?: () => Promise<void>;
} = {}) {
  const elements = new Map<string, ReturnType<typeof makeElement>>();
  // The page's first script sees only what stands above it.
  const above = html.slice(0, html.indexOf("<script>", html.indexOf('id="ready-words"')));
  const element = (id: string, page = html) => {
    if (!page.includes(`id="${id}"`)) return null as never;
    return elements.get(id) ?? elements.set(id, makeElement()).get(id)!;
  };
  const [json, script] = (readyWords ? injectReadyWords(html, readyWords) : html)
    .split('id="ready-words">')[1].split("<script>").map((part) => part.split("</script>")[0]);
  element("ready-words").textContent = json;
  element("speak").disabled = true;
  element("stop").disabled = true;
  element("morph").checked = affixes;
  let arrived = above;
  const tab = { hidden: false, getElementById: (id: string) => element(id, arrived), addEventListener() {}, querySelector: () => null };
  vi.stubGlobal("document", tab);
  vi.stubGlobal("window", { setTimeout: (run: () => void) => setTimeout(run) });
  vi.stubGlobal("requestAnimationFrame", () => {});
  vi.stubGlobal("fetch", async () => new Response());
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: visit } as unknown as PerformanceEntry]);

  // In a browser, main.ts sees what the script in the page declares.
  const declared = new Function(`${script}\nreturn { firstWord, nextReadyWord, fillWord };`)() as object;
  for (const [name, value] of Object.entries(declared)) vi.stubGlobal(name, value);
  arrived = html;

  const voice = download(undefined);
  const words = download(generator);
  const asked: string[] = [];
  const speakText = vi.fn();
  const openSound = vi.fn();
  const engine = { ctx: { state: "running" }, prime: openSound, start: startSound, setBody() {}, setSource() {}, setVolume() {}, testSpeed() {} };
  vi.resetModules();
  const unlockSound = vi.fn();
  vi.doMock("./iosAudio.ts", () => ({ isLikelyIosSafari: () => false, unlockIosPlaybackSession: unlockSound }));
  vi.doMock("./chimera/wasm/chimera.ts", () => ({ initChimera: () => { asked.push("voice"); return voice.promise; } }));
  vi.doMock("./chimera/worklet/processor.ts?worker&url", () => ({ default: "worklet.js" }));
  vi.doMock("./chimera/ui/speech.ts", () => ({ speakText, stopSpeaking() {} }));
  vi.doMock("./chimera/audio/AudioEngine.ts", () => ({ engine }));
  vi.doMock("./chimera/ui/headView.ts", () => { asked.push("head"); return { mountHead: () => ({ setBody() {} }) }; });
  vi.doMock("../../dist/index.js", () => { asked.push("generator"); return words.promise; });
  const shown = () => ({ written: element("word").textContent, ipa: element("ipa").textContent });
  const firstPaint = shown();
  await import("./main.ts");

  return {
    voice, words, asked, speakText, unlockSound, openSound, firstPaint, shown,
    status: () => element("status").textContent,
    statusIsError: () => element("status").classList.contains("error"),
    canSpeak: () => !element("speak").disabled,
    switchAffixes: (on: boolean) => { element("morph").checked = on; },
    choose: (id: "body" | "rate", value: string) => { element(id).value = value; },
    hide: () => { tab.hidden = true; },
    press: (id: "generate" | "both" | "stop") => element(id).click(),
    /** What the page shows for its word, and what it gives the voice when Speak is pressed. */
    async speak() {
      const calls = speakText.mock.calls.length;
      element("speak").click();
      await until(() => expect(speakText).toHaveBeenCalledTimes(calls + 1));
      return { ...shown(), spoken: speakText.mock.lastCall![0] };
    },
  };
}

beforeEach(() => { vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => {
  vi.doUnmock("./iosAudio.ts");
  vi.doUnmock("./chimera/wasm/chimera.ts");
  vi.doUnmock("./chimera/worklet/processor.ts?worker&url");
  vi.doUnmock("./chimera/ui/speech.ts");
  vi.doUnmock("./chimera/audio/AudioEngine.ts");
  vi.doUnmock("./chimera/ui/headView.ts");
  vi.doUnmock("../../dist/index.js");
  vi.resetModules();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ready-made words", () => {
  it.each([["with", true], ["without", false]])("look and sound like the words that the page makes itself, %s affixes", async (_, affixes) => {
    const page = await openPage({ affixes });
    page.voice.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    const readyMade = [];
    for (let i = 0; i < COUNT; i++) { page.press("generate"); readyMade.push(await page.speak()); }

    page.words.arrive();
    await until(() => expect(page.asked).toContain("head"));
    const live = [];
    const expected = [];
    // The build uses these seeds too. A few more, because it skips some words.
    for (let seed = 0; seed < 4 * COUNT; seed++) {
      vi.spyOn(Math, "random").mockImplementation(generator.createSeededRng(seed));
      page.press("generate");
      live.push(await page.speak());
      const word = generator.generateWord({ seed, morphology: affixes });
      expected.push({ written: word.written.clean, ipa: `/${word.pronunciation}/`, spoken: generator.toNarrowPronunciation(word) });
    }
    expect(live).toEqual(expected);
    expect(live).toEqual(expect.arrayContaining(readyMade));
  });

  it("are put into the page by the build", () => {
    const { scripts } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { scripts: Record<string, string> };
    expect(scripts.build).toContain("vite build");
    expect(scripts.postbuild).toBe("node scripts/inject-ready-words.js"); // npm runs it after "build".
  });

  it("are there for the first paint", () => {
    // Chrome waits for this element before it paints, so it has to come after the script.
    const [, waitsFor] = /<link rel="expect" href="#(.+?)" blocking="render"/.exec(html)!;
    expect(html.indexOf(`id="${waitsFor}"`)).toBeGreaterThan(html.indexOf("if (firstWord) fillWord(firstWord);"));
  });

  it("leave out repeated spellings, real words, and words that look or sound rude", () => {
    const sound = (...sounds: string[]) => sounds.map((sound) => ({ sound }));
    const bich = [{ onset: sound("b"), nucleus: sound("ɪ"), coda: sound("tʃ") }];
    const words = ["wug", "yellow", "bich", "blick", "Prickies", "wug", "tulver", "mave"];
    const generateWord = ({ seed }: { seed: number }) =>
      ({ written: { clean: words[seed] }, pronunciation: "", syllables: words[seed] === "bich" ? bich : [] });
    const { withAffixes, withoutAffixes } = makeReadyWords({ generateWord, toNarrowPronunciation: () => "" }, 2);
    expect([withAffixes, withoutAffixes].map((list) => list.map(({ written }) => written))).toEqual([["wug", "blick"], ["tulver", "mave"]]);
  });

  it("change at every press, and give way to new ones when the generator is there", async () => {
    const page = await openPage();
    const seen = [page.firstPaint];
    for (let i = 1; i < COUNT; i++) { page.press(i % 2 ? "generate" : "both"); seen.push(page.shown()); }
    expect(spellings(seen)).toEqual(spellings(ready.withAffixes));
    expect(page.unlockSound).toHaveBeenCalledTimes(COUNT - 1); // an iPhone plays sound only after a press unlocks it
    page.press("stop");
    await new Promise((resolve) => setTimeout(resolve, 30)); // enough to ask for another file too early
    expect(page.asked).toEqual(["voice"]);

    page.voice.arrive();
    await until(() => expect(page.asked).toEqual(["voice", "generator"]));
    page.press("both");
    await until(() => expect(page.speakText).toHaveBeenCalledOnce());
    const { written } = page.shown();
    expect(page.speakText.mock.lastCall![0]).toBe(ready.withAffixes.find((word) => word.written === written)!.narrow);

    page.words.arrive();
    await until(() => expect(page.asked).toEqual(["voice", "generator", "head"]));
    expect(page.shown().written).toBe(written);
    vi.spyOn(Math, "random").mockImplementation(generator.createSeededRng(12345));
    page.press("generate");
    expect(page.shown().written).toBe(generator.generateWord({ seed: 12345, morphology: true }).written.clean);
  });

  it("have no affixes while the affix switch is off", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] }); // or the page asks for new words in 20 seconds, during a later test
    const page = await openPage({ affixes: false });
    const seen = [page.firstPaint];
    for (let i = 1; i < COUNT; i++) { page.press("generate"); seen.push(page.shown()); }
    expect(spellings(seen)).toEqual(spellings(ready.withoutAffixes));
    page.switchAffixes(true);
    page.press("generate");
    expect(spellings(ready.withAffixes)).toContain(page.shown().written);
  });

  it("start without affixes when the browser may still turn the switch off", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] }); // or the page asks for new words in 20 seconds, during a later test
    const page = await openPage({ visit: "back_forward" });
    expect(spellings(ready.withoutAffixes)).toContain(page.firstPaint.written);
  });

  it("give way to new ones even if the voice's download is stuck", async () => {
    vi.useFakeTimers();
    const page = await openPage();
    await vi.advanceTimersByTimeAsync(19_000);
    expect(page.asked).toEqual(["voice"]);
    await vi.advanceTimersByTimeAsync(1_000);
    vi.useRealTimers();
    await until(() => expect(page.asked).toEqual(["voice", "generator"]));
  });

  it("keep the voice working when the generator does not load, and the page says so", async () => {
    const page = await openPage();
    const message = "New words did not load. Check your connection, then reload the page.";
    page.voice.arrive();
    page.words.fail();
    await until(() => expect(page.status()).toBe(message));
    page.press("generate");
    expect(page.status()).toBe(message);
    const { written, spoken } = await page.speak();
    expect(spoken).toBe(ready.withAffixes.find((word) => word.written === written)!.narrow);
    await until(() => expect(page.status()).toBe(message));
  });

  it("do not hide that the voice did not load", async () => {
    const page = await openPage();
    page.voice.fail();
    await until(() => expect(page.asked).toEqual(["voice", "generator"]));
    page.press("generate");
    expect(page.status()).toBe("Voice engine failed: offline");
    expect(page.canSpeak()).toBe(false);
    page.words.fail();
    const both = "New words did not load. Check your connection, then reload the page. Voice engine failed: offline";
    await until(() => expect(page.status()).toBe(both));
  });

  it("may be missing: then the first word comes from the generator, which does not wait for the voice", async () => {
    const page = await openPage({ readyWords: null });
    page.press("both");
    expect(page.shown()).toEqual({ written: "", ipa: "" });
    page.words.arrive();
    await until(() => expect(page.shown().written).not.toBe(""));
    expect(page.canSpeak()).toBe(false);
    page.voice.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
  });
});

describe("Generate + speak, pressed before the voice is there,", () => {
  const PROMISE = "Voice still loading… It will speak your word as soon as it is ready.";
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30)); // enough for a word that should not come

  it("speaks once the voice is there: one word, the one on the page, in the voice chosen by then", async () => {
    const page = await openPage();
    expect(page.openSound).not.toHaveBeenCalled();
    page.press("both");
    expect(page.openSound).toHaveBeenCalledOnce(); // Safari only lets a press open the sound
    expect(page.status()).toBe(PROMISE);
    page.press("both");
    page.press("generate");
    expect(page.status()).toBe(PROMISE);
    page.choose("body", "child");
    page.choose("rate", "1.5");
    page.voice.arrive();
    await until(() => expect(page.speakText).toHaveBeenCalled());
    await settle();
    const { written } = page.shown();
    const { narrow } = ready.withAffixes.find((word) => word.written === written)!;
    expect(page.speakText.mock.calls).toEqual([[narrow, { body: { female: 0, child: 1 }, rate: 1.5, f0: 260 }]]);
  });

  it.each([["Stop was pressed", "stop"], ["the tab is hidden by then", "hide"]] as const)("stays silent if %s", async (_, how) => {
    const page = await openPage();
    page.press("both");
    if (how === "stop") page.press("stop");
    else page.hide();
    page.voice.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    await settle();
    expect(page.speakText).not.toHaveBeenCalled();
    expect(page.status()).toBe("Voice ready — generate a word, then Speak.");
  });

  it("stays silent if Stop comes before the sound has started", async () => {
    const sound = download(undefined);
    const page = await openPage({ sound: sound.promise });
    page.press("both");
    page.voice.arrive();
    await until(() => expect(page.status()).toMatch(/^Speaking/));
    page.press("stop");
    sound.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    await settle();
    expect(page.speakText).not.toHaveBeenCalled();
    expect(page.status()).toBe("Stopped.");
    await page.speak();
  });

  it("keeps Stopped status when a cancelled audio start later rejects", async () => {
    const sound = download<void>(undefined);
    const page = await openPage({ sound: sound.promise });
    page.voice.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    page.press("both");
    await until(() => expect(page.status()).toMatch(/^Speaking/));
    page.press("stop");
    expect(page.status()).toBe("Stopped.");
    expect(page.canSpeak()).toBe(true);
    sound.fail();
    await settle();
    expect(page.status()).toBe("Stopped.");
    expect(page.statusIsError()).toBe(false);
  });

  it("keeps Speak disabled while a newer turn is still starting audio", async () => {
    const calls = [download<void>(undefined), download<void>(undefined)];
    let n = 0;
    const page = await openPage({ startSound: () => calls[n++].promise });
    page.voice.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    page.press("both");
    page.press("both");
    expect(page.canSpeak()).toBe(false);
    calls[0].arrive();
    await settle();
    expect(page.canSpeak()).toBe(false);
    calls[1].arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    expect(page.speakText).toHaveBeenCalledOnce();
  });

  it("speaks even if the new words did not load", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const page = await openPage();
    await vi.advanceTimersByTimeAsync(20_000); // now the page stops waiting for the voice before it asks for new words
    vi.useRealTimers();
    page.words.fail();
    await until(() => expect(page.status()).toMatch(/^New words did not load/));
    page.press("both");
    page.voice.arrive();
    await until(() => expect(page.speakText).toHaveBeenCalledOnce());
  });

  it("is given up a minute after the last press", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const page = await openPage();
    page.press("both");
    await vi.advanceTimersByTimeAsync(50_000);
    page.press("both");
    await vi.advanceTimersByTimeAsync(59_000);
    expect(page.status()).toBe(PROMISE);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(page.status()).toBe("Voice still loading…");
    vi.useRealTimers();
    page.voice.arrive();
    await until(() => expect(page.canSpeak()).toBe(true));
    await settle();
    expect(page.speakText).not.toHaveBeenCalled();
  });

  it("promises nothing once the voice has failed", async () => {
    const page = await openPage();
    page.press("both");
    page.voice.fail();
    await until(() => expect(page.status()).toBe("Voice engine failed: offline"));
    page.press("both");
    page.press("stop");
    expect(page.status()).toBe("Voice engine failed: offline");
    expect(page.openSound).toHaveBeenCalledOnce();
  });
});
