import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioEngine } from "./chimera/audio/AudioEngine.ts";
import type { Plan } from "./chimera/wasm/types.ts";
import { writeGestures } from "./chimera/wasm/wire.ts";

vi.mock("./chimera/wasm/chimera.ts", () => ({ chimeraModule: () => null }));

/** [seconds of audio, share of the audio thread's time] */
type Reading = [clock: number, load: number];

/** What the worklet reports on a device where the voice takes `load`: an average that climbs from zero. */
const readings = (load: number): Reading[] =>
  Array.from({ length: 31 }, (_, i) => (i + 1) * 0.016).map((clock) => [clock, load * (1 - 0.95 ** (clock * 375))]);

let deviceRate: number;
let longBuffers: boolean;
/** Every sound output the page opened, in order. */
let opened: { sampleRate: number; latencyHint?: string | number; state: string }[];
let engine: AudioEngine;

/** Stands in for the browser's silent run and lets the test decide when it ends. */
function silentRun(report: Reading[], { module = Promise.resolve(), end = Promise.resolve() } = {}) {
  let port: { onmessage?: (e: { data: unknown }) => void } = {};
  vi.stubGlobal("AudioWorkletNode", class {
    port = (port = {});
    connect() {}
  });
  vi.stubGlobal("OfflineAudioContext", class {
    audioWorklet = { addModule: () => module };
    destination = {};
    async startRendering() {
      for (const [clock, load] of report) port.onmessage?.({ data: { type: "telemetry", t: { clock }, load } });
      await end;
    }
  });
}

/** The rate the voice runs at after a press. */
const press = (): number => {
  engine.prime();
  return engine.sampleRate;
};

beforeEach(async () => {
  deviceRate = 48000;
  longBuffers = true;
  opened = [];
  vi.stubGlobal("window", {
    AudioContext: class {
      sampleRate: number;
      latencyHint?: string | number;
      baseLatency: number;
      state = "running";
      constructor({ sampleRate = deviceRate, latencyHint }: AudioContextOptions) {
        this.sampleRate = sampleRate;
        this.latencyHint = latencyHint;
        this.baseLatency = typeof latencyHint === "number" && longBuffers ? latencyHint : 0.005;
        opened.push(this);
      }
      resume = async () => {};
      close = async () => {
        this.state = "closed";
      };
    },
  });
  vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false }));
  vi.resetModules();
  ({ engine } = await import("./chimera/audio/AudioEngine.ts"));
});

afterEach(() => vi.unstubAllGlobals());

describe("the voice's sample rate", () => {
  it.each([
    ["a fast computer", 48000, 0.33, 48000],
    ["a fast computer at 44.1 kHz", 44100, 0.33, 44100],
    ["a fast computer with a 192 kHz sound device", 192000, 0.33, 48000],
    ["a computer whose headset runs at 16 kHz", 16000, 0.33, 36000],
    ["a slow phone", 48000, 0.95, 36000],
    ["a slow phone at 44.1 kHz", 44100, 0.95, 36000],
    ["a slow computer with a 192 kHz sound device", 192000, 0.95, 36000],
  ])("on %s (%i Hz, load %f) is %i Hz", async (_device, own, load, rate) => {
    deviceRate = own;
    silentRun(readings(load));
    await engine.testSpeed();
    expect(press()).toBe(rate);
    // the first output only tells the device's rate; it must not stay open
    expect(opened.filter((o) => o.state === "running")).toHaveLength(1);
  });

  it.each([
    ["a slow phone", 0.95, true, 0.05, [0.15, undefined]],
    ["a slow phone whose browser gives no longer buffer", 0.95, false, 0.05, [undefined, undefined]],
    ["a fast computer", 0.33, true, "interactive", [undefined, undefined]],
  ])("on %s (load %f, %s) asks for a buffer of %s and lets the words wait %j", async (_device, load, long, buffer, waits) => {
    longBuffers = long;
    silentRun(readings(load));
    await engine.testSpeed();
    press();
    const send = vi.spyOn(engine as unknown as { send(message: { lead?: number }): void }, "send");
    engine.schedule({ gestures: [], segments: [], end: 1 });
    engine.schedule({ gestures: [], segments: [], end: 1 });
    expect(opened[0].latencyHint).toBe(buffer);
    expect(send.mock.calls.map(([message]) => message.lead)).toEqual(waits);
  });

  it("leaves a fast computer at its own rate when another program slows most of the run down", async () => {
    silentRun(readings(0.33).map(([clock, load]) => [clock, clock > 0.25 ? 2 : load]));
    await engine.testSpeed();
    expect(press()).toBe(48000);
  });

  it("is the light one for a press before the silent run is over", async () => {
    silentRun([], { module: new Promise(() => {}) });
    void engine.testSpeed();
    expect(press()).toBe(36000);
  });

  it.each([
    ["the full one after all on a fast computer", 0.33, "a tap that asked for no word", 48000],
    ["still the light one on a slow phone", 0.95, "a tap that asked for no word", 36000],
    ["still the light one", 0.33, "a tap that asked for a word", 36000],
  ])("is %s (load %f) when the silent run ends after %s", async (_result, load, tap, rate) => {
    let loaded = () => {};
    silentRun(readings(load), { module: new Promise((done) => { loaded = () => done(undefined); }) });
    const run = engine.testSpeed();
    press();
    if (tap.endsWith("a word")) {
      vi.spyOn(engine as unknown as { buildGraph(): Promise<void> }, "buildGraph").mockResolvedValue();
      void engine.start();
    }
    loaded();
    await run;
    expect(press()).toBe(rate);
    expect(opened.filter((o) => o.state === "running")).toHaveLength(1);
    expect(opened).toHaveLength(rate === 48000 ? 2 : 1);
    expect(engine.ctx?.sampleRate).toBe(rate);
  });

  it("is chosen when the page is first shown, if it opened in a background tab", async () => {
    const tab = Object.assign(new EventTarget(), { hidden: true });
    vi.stubGlobal("document", tab);
    silentRun(readings(0.95));
    const run = engine.testSpeed();
    await new Promise((later) => setTimeout(later));
    // a background tab gets so little time that the readings above say nothing about this fast computer
    silentRun(readings(0.33));
    tab.hidden = false;
    tab.dispatchEvent(new Event("visibilitychange"));
    await run;
    expect(press()).toBe(48000);
  });

  it.each([
    ["the worklet does not load", () => silentRun([], { module: Promise.reject(new Error("offline")) })],
    ["the run stops", () => silentRun([], { end: Promise.reject(new Error("no memory")) })],
    ["the engine reports nothing", () => silentRun([])],
    ["the browser has no OfflineAudioContext", () => {}],
    ["the browser has no worklet in it", () => vi.stubGlobal("OfflineAudioContext", class {})],
  ])("stays as it was when %s", async (_failure, arrange) => {
    arrange();
    await engine.testSpeed();
    expect(press()).toBe(48000);
  });

  it("stays as it was in a browser that refuses another rate", async () => {
    const Any = window.AudioContext;
    window.AudioContext = class extends Any {
      constructor(o: AudioContextOptions = {}) {
        if (o.sampleRate) throw new DOMException("not supported", "NotSupportedError");
        super(o);
      }
    };
    silentRun(readings(0.95));
    await engine.testSpeed();
    expect(press()).toBe(48000);
  });

  // At too low a rate the voice model is unstable and roars at the limiter, 0.75.
  it.each([
    ["male", { female: 0, child: 0 }],
    ["female", { female: 1, child: 0 }],
    ["child", { female: 0, child: 1 }],
  ])("on a slow phone is one at which the %s voice is stable", async (_voice, body) => {
    silentRun(readings(0.95));
    await engine.testSpeed();
    const rate = press();
    const { initChimera, chimeraModule, call } = await vi.importActual<typeof import("./chimera/wasm/chimera.ts")>("./chimera/wasm/chimera.ts");
    await initChimera(readFileSync(new URL("./chimera/wasm/chimera.wasm", import.meta.url)));
    const phrase = { segments: call("tokenizeIpa", { text: "ɑ" }), intonation: "statement", pause: 0 };
    const { gestures, end } = call<Plan>("planPhrases", { phrases: [phrase], options: { body, t0: 0, rate: 1, f0: 200 } });
    const { exports } = await WebAssembly.instantiate(chimeraModule(), {});
    const { memory, ...x } = exports as { memory: WebAssembly.Memory } & Record<string, (...a: number[]) => number>;
    const voice = x.engine_new(rate);
    x.engine_set_body(voice, body.female, body.child);
    x.engine_schedule(voice, writeGestures(memory.buffer, x.engine_records(voice), gestures, 100), 0, 1);
    let loudest = 0;
    for (let t = 0; t < end; t += 128 / rate) {
      for (const sample of new Float32Array(memory.buffer, x.engine_render(voice, 128), 128)) loudest = Math.max(loudest, Math.abs(sample));
    }
    expect(loudest).toBeGreaterThan(0.1);
    expect(loudest).toBeLessThan(0.6);
  });
});

it("is tested once by the page, before Speak can be pressed", async () => {
  const elements = new Map<string, Record<string, unknown>>();
  const element = (id: string) => elements.get(id) ?? elements.set(id, {
    value: "", checked: false, disabled: false, style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {},
  }).get(id)!;
  element("speak").disabled = true;
  vi.stubGlobal("document", { getElementById: element, addEventListener() {} });
  vi.stubGlobal("requestAnimationFrame", () => {});
  vi.stubGlobal("fetch", async () => new Response());
  vi.stubGlobal("firstWord", { written: "wug", ipa: "wʌɡ" }); // For a page that has its first word ready-made.
  Object.assign(window, { setTimeout: () => 0 });
  const couldSpeak: unknown[] = [];
  const testSpeed = async () => { couldSpeak.push(!element("speak").disabled); };
  const mountHead = vi.fn(() => ({}));
  vi.doMock("../../dist/index.js", () => ({ generateWord: () => ({ written: { clean: "wug" }, pronunciation: "wʌɡ" }) }));
  vi.doMock("./chimera/wasm/chimera.ts", () => ({ initChimera: async () => {} }));
  vi.doMock("./chimera/ui/speech.ts", () => ({ speakText() {}, stopSpeaking() {} }));
  vi.doMock("./chimera/audio/AudioEngine.ts", () => ({ engine: { testSpeed } }));
  vi.doMock("./chimera/ui/headView.ts", () => ({ mountHead }));
  await import("./main.ts");
  await vi.waitFor(() => expect(element("speak").disabled).toBe(false));
  await vi.waitFor(() => expect(mountHead).toHaveBeenCalled());
  expect(couldSpeak).toEqual([false]);
});
