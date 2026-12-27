import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioEngine } from "./chimera/audio/AudioEngine.ts";
import type { Plan } from "./chimera/wasm/types.ts";
import { writeGestures } from "./chimera/wasm/wire.ts";

/** One sound output that the page opened. */
interface Output {
  sampleRate: number;
  latencyHint?: string | number;
  state: string;
  /** Seconds it is behind. */
  late: number;
  playbackStats?: { underrunDuration: number };
  onstatechange?: () => void;
}

let deviceRate: number;
let refusesRates: boolean;
let failAddModule: boolean;
let opened: Output[];
let engine: AudioEngine;

/** The rate the voice runs at after a tap that asks for no word. */
const tap = (): number => {
  engine.prime();
  return engine.sampleRate;
};

const message = { type: "telemetry", t: { clock: 1 }, load: 1 };

/** Let time pass. The voice reports about 60 times a second. */
async function pass(ms: number): Promise<void> {
  for (let t = 0; t < ms; t += 20) {
    await vi.advanceTimersByTimeAsync(20);
    (engine as unknown as { node: { port: { onmessage(e: unknown): void } } }).node.port.onmessage({ data: message });
  }
}

/** Speak a word of one second and wait until it is over. `lose` runs in the middle of it, or `at` ms into it. Gives the rate it is spoken at. */
async function word(lose = () => {}, at = 500): Promise<number> {
  await engine.start();
  const rate = engine.sampleRate;
  engine.schedule({ gestures: [], segments: [], end: 1 });
  await pass(at);
  lose();
  await pass(2000 - at);
  return rate;
}

const output = () => engine.ctx as unknown as Output;

/** The sound falls behind, as every browser shows it. */
const late = (seconds: number) => () => { output().late += seconds; };

/** Chromium leaves blocks out and stays in time. */
const skipped = (seconds: number) => () => { output().playbackStats = { underrunDuration: seconds }; };

/** The rates of three words of which the first loses sound. */
const threeWords = async (lose = () => {}) => [await word(lose), await word(), await word()];

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "performance"] });
  deviceRate = 48000;
  refusesRates = false;
  failAddModule = false;
  opened = [];
  vi.stubGlobal("window", {
    AudioContext: class implements Output {
      sampleRate: number;
      latencyHint?: string | number;
      state = "running";
      late = 0;
      get currentTime() {
        return performance.now() / 1000 - this.late;
      }
      constructor({ sampleRate, latencyHint }: AudioContextOptions) {
        if (sampleRate && refusesRates) throw new DOMException("not supported", "NotSupportedError");
        this.sampleRate = sampleRate ?? deviceRate;
        this.latencyHint = latencyHint;
        opened.push(this);
      }
      resume = async () => {};
      close = async () => {
        this.state = "closed";
      };
      audioWorklet = {
        addModule: async () => {
          if (failAddModule) throw new TypeError("Failed to fetch worklet");
        },
      };
      createGain = () => ({ gain: {}, connect() {} });
      createAnalyser = () => ({ connect() {} });
    },
  });
  vi.stubGlobal("AudioWorkletNode", class {
    port = { postMessage() {} };
    connect() {}
  });
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 Chrome/150.0.0.0 Safari/537.36" });
  message.load = 1;
  vi.resetModules();
  vi.doMock("./chimera/wasm/chimera.ts", () => ({ chimeraModule: () => null }));
  ({ engine } = await import("./chimera/audio/AudioEngine.ts"));
});

afterEach(() => {
  vi.doUnmock("./chimera/wasm/chimera.ts");
  vi.resetModules();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("the voice's sample rate", () => {
  it.each([
    ["a 48 kHz sound device", 48000, 48000],
    ["a 44.1 kHz sound device", 44100, 44100],
    ["a 192 kHz sound device", 192000, 48000],
    ["a headset that runs at 16 kHz", 16000, 36000],
  ])("on %s (%i Hz) is %i Hz", (_device, own, rate) => {
    deviceRate = own;
    expect(tap()).toBe(rate);
    // the first output may only tell the device's rate; it must not stay open
    expect(opened.filter((o) => o.state === "running")).toHaveLength(1);
  });

  it.each([
    ["changes after a word that came late", late(0.3), 36000],
    ["changes after a word with holes", skipped(0.3), 36000],
    ["stays after words with a hiccup", late(0.05), 48000],
  ])("%s", async (_what, lose, rate) => {
    expect(await threeWords(lose)).toEqual([48000, rate, rate]);
    await word(late(0.5));
    // however bad the light one is, there is no third
    expect(opened.map((o) => o.state)).toEqual(rate === 36000 ? ["closed", "running"] : ["running", "running"]);
    // the head follows the voice that speaks
    expect((engine as unknown as { listeners: Set<unknown> }).listeners.size).toBe(0);
    const heard = vi.fn();
    engine.onTelemetry(heard);
    await pass(20);
    expect([engine.latest, heard.mock.calls]).toEqual([message, [[message]]]);
  });

  // The clock stands still after a few ms until the sound device runs, in Chromium for up to a second.
  it.each([0.3, 1.1, 5])("stays after a word that a slow sound device starts %s s late", async (seconds) => {
    expect([await word(late(seconds), 20), await word(), await word()]).toEqual([48000, 48000, 48000]);
  });

  it("stays after a word that the browser paused, as it does for a call", async () => {
    const paused = () => { late(5)(); output().onstatechange?.(); };
    expect(await threeWords(paused)).toEqual([48000, 48000, 48000]);
    // a later word that breaks up on its own still counts
    expect([await word(late(0.3)), await word()]).toEqual([48000, 36000]);
  });

  it.each([
    ["Chromium drops more of it at the light rate", "Chrome/150.0.0.0 Safari/537.36", 48000],
    ["Safari plays it slower, and less so at the light rate", "Version/26.0 Safari/605.1.15", 36000],
    ["Firefox plays it slower, and less so at the light rate", "Gecko/20100101 Firefox/150.0", 36000],
  ])("on a device too slow for either rate: %s", async (_what, browser, rate) => {
    vi.stubGlobal("navigator", { userAgent: `Mozilla/5.0 ${browser}` });
    message.load = 1.5;
    expect(await threeWords(late(0.5))).toEqual([48000, rate, rate]);
    // the word tells, not one report of it
    message.load = 1.3;
    await word(() => { late(0.5)(); message.load = 1.4; }, 1000);
    expect(await word()).toBe(36000);
  });

  it("comes with a longer buffer when it is the light one", async () => {
    await threeWords(late(0.5));
    expect(opened.map((o) => o.latencyHint)).toEqual(["interactive", 0.05]);
  });

  it("does not change in the middle of a word", async () => {
    await engine.start();
    engine.schedule({ gestures: [], segments: [], end: 1 });
    await pass(200);
    late(0.5)();
    await pass(300);
    engine.schedule({ gestures: [], segments: [], end: 1 }); // replaces the first word
    await pass(500);
    late(0.5)();
    await pass(500);
    expect(opened).toHaveLength(1);
    await pass(1000);
    expect(opened).toHaveLength(2);
    engine.schedule({ gestures: [], segments: [], end: 1 });
    expect(tap()).toBe(48000); // a tap beside the button
    expect(await word()).toBe(36000);
  });

  it("changes after a loss that Chromium counts only a second later", async () => {
    await word();
    skipped(0.3)(); // 0.7 s after a word of 1 s
    await pass(500);
    expect(await word()).toBe(36000);
  });

  it("stays with the output that works until the sound device of the lighter one runs", async () => {
    await word(late(0.5));
    late(1.9)(); // it says "running", but its clock has only just begun
    opened[1].late = performance.now() / 1000 - 0.05;
    expect(await word()).toBe(48000);
    expect(await word()).toBe(36000);
  });

  it("stays with the output that works while the lighter one has no voice", async () => {
    await word(() => {
      late(0.5)();
      vi.stubGlobal("AudioWorkletNode", class { constructor() { throw new Error("offline"); } });
    });
    expect(await threeWords(() => {})).toEqual([48000, 48000, 48000]);
  });

  it("closes a failed light output and retries stepping down once loading succeeds again", async () => {
    await word(() => {
      late(0.5)();
      failAddModule = true;
    });
    failAddModule = false;
    expect([await word(late(0.5)), await word()]).toEqual([48000, 36000]);
    expect(opened.map((o) => ({ sampleRate: o.sampleRate, state: o.state }))).toEqual([
      { sampleRate: 48000, state: "closed" },
      { sampleRate: 36000, state: "closed" },
      { sampleRate: 36000, state: "running" },
    ]);
  });

  it("stays with the output that works when the lighter one does not start", async () => {
    await word(late(0.5));
    opened[1].state = "suspended"; // seen in WebKit on Linux
    expect(await threeWords(late(0.5))).toEqual([48000, 48000, 48000]);
    expect(opened.map((o) => o.state)).toEqual(["running", "suspended"]);
    // Safari starts it at a tap, so the word after that one finds it running
    Object.assign(opened[1], { async resume() { opened[1].state = "running"; } });
    expect(await threeWords(() => {})).toEqual([36000, 36000, 36000]);
  });

  it("stays as it was in a browser that refuses another rate", async () => {
    refusesRates = true;
    expect(await threeWords(late(0.5))).toEqual([48000, 48000, 48000]);
  });

  // At too low a rate the voice model is unstable and roars at the limiter, 0.75.
  it.each([
    ["male", { female: 0, child: 0 }],
    ["female", { female: 1, child: 0 }],
    ["child", { female: 0, child: 1 }],
  ])("is one at which the %s voice is stable, even the light one", async (_voice, body) => {
    await word(late(0.5));
    const rate = await word();
    expect(rate).toBeLessThan(44100);
    vi.useRealTimers();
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
