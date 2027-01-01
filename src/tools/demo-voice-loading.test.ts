import { afterEach, expect, it, vi } from "vitest";

const VOICE = "../../demo/vocal";

/** Runs the voice page's script on a stand-in document, with stand-ins for the files it loads. */
async function openPage({ initChimera = async () => {}, mountHead = () => ({}) }) {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  const elements = new Map<string, ReturnType<typeof makeElement>>();
  const element = (id: string) => elements.get(id) ?? elements.set(id, makeElement()).get(id)!;
  const askForRepair = vi.fn((event: Event) => event.type);
  vi.stubGlobal("document", {
    getElementById: element,
    addEventListener() {},
    querySelector: (selector: string) => selector === "script[type=module]" && { dispatchEvent: askForRepair },
  });
  vi.stubGlobal("window", { setTimeout });
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("requestAnimationFrame", () => {});
  // The script in vocal.html declares these. This page has no ready-made words.
  vi.stubGlobal("firstWord", undefined);
  vi.stubGlobal("nextReadyWord", () => undefined);
  vi.stubGlobal("fillWord", (word: { written: string }) => { element("word").textContent = word.written; });
  vi.stubGlobal("fetch", async () => new Response());
  let words = 0;
  vi.resetModules();
  vi.doMock("../../dist/index.js", () => ({ generateWord: () => ({ written: { clean: `word ${++words}` }, pronunciation: "" }), toNarrowPronunciation: () => "" }));
  vi.doMock(`${VOICE}/iosAudio.ts`, () => ({ isLikelyIosSafari: () => false, unlockIosPlaybackSession() {} }));
  vi.doMock(`${VOICE}/chimera/wasm/chimera.ts`, () => ({ initChimera }));
  vi.doMock(`${VOICE}/chimera/ui/speech.ts`, () => ({ speakText() {}, stopSpeaking() {} }));
  vi.doMock(`${VOICE}/chimera/audio/AudioEngine.ts`, () => ({ engine: { prime() {}, start: async () => {} } }));
  vi.doMock(`${VOICE}/chimera/ui/headView.ts`, () => ({ mountHead }));
  await import(`${VOICE}/main.ts`);
  return {
    askForRepair,
    head: () => element("head").textContent,
    shows: () => ({ word: element("word").textContent, status: element("status").textContent }),
    press: (id: string) => element(id).click(),
  };
}

function makeElement() {
  let onClick = () => {};
  return {
    textContent: "", value: "", checked: false, disabled: false,
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type: string, listener: () => void) { if (type === "click") onClick = listener; },
    click: () => onClick(),
  };
}

const until = (check: () => void) => vi.waitFor(check, { timeout: 5000 });
afterEach(() => {
  vi.doUnmock("../../dist/index.js");
  vi.doUnmock(`${VOICE}/iosAudio.ts`);
  vi.doUnmock(`${VOICE}/chimera/wasm/chimera.ts`);
  vi.doUnmock(`${VOICE}/chimera/ui/speech.ts`);
  vi.doUnmock(`${VOICE}/chimera/audio/AudioEngine.ts`);
  vi.doUnmock(`${VOICE}/chimera/ui/headView.ts`);
  vi.resetModules();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("downloads the voice engine again after a lost connection, and keeps the word on screen", async () => {
  const initChimera = vi.fn(async () => {}).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const page = await openPage({ initChimera });
  await vi.advanceTimersByTimeAsync(1000);
  await until(() => expect(page.shows()).toEqual({ word: "word 1", status: expect.stringMatching(/ready/i) as string }));
  expect(initChimera).toHaveBeenCalledTimes(2);
});

it("keeps saying why there is no voice, and asks for a repair", async () => {
  const page = await openPage({ initChimera: () => Promise.reject(new Error("HTTP 500")) });
  await until(() => expect(page.shows()).toEqual({ word: "word 1", status: "Voice engine failed: HTTP 500" }));
  page.press("generate");
  expect(page.shows()).toEqual({ word: "word 2", status: "Voice engine failed: HTTP 500" });
  expect(page.askForRepair).toHaveReturnedWith("error");
});

it("does without a repair when only the 3D head fails", async () => {
  const page = await openPage({ mountHead: () => { throw new Error("no WebGL"); } });
  await until(() => expect(page.head()).toBe("The 3D head did not load. The voice still works."));
  expect(page.askForRepair).not.toHaveBeenCalled();
});
