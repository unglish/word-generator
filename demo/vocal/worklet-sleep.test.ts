import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FromWorklet, ToWorklet } from "./chimera/worklet/protocol.ts";

const RATE = 48000;
const BLOCK = 128;
/** where the fake engine's memory holds its samples, telemetry and gesture records */
const SAMPLES = 0, TELEMETRY = 1024, RECORDS = 4096;

/** Stands in for the wasm engine: sounds until `soundUntil` and counts the blocks it renders. */
class FakeEngine {
  memory = new WebAssembly.Memory({ initial: 1 });
  renders = 0;
  clock = 0;
  soundUntil = 0;
  exports: Record<string, unknown> = {
    memory: this.memory,
    engine_new: () => 1,
    engine_body_female: () => 0,
    engine_body_child: () => 0,
    engine_n_ph: () => 0,
    engine_n_or: () => 0,
    engine_values: () => TELEMETRY,
    engine_records: () => RECORDS,
    engine_tele_labels: () => RECORDS,
    engine_beat_step: () => -1,
    engine_set_body: () => (this.clock = 0),
    engine_set_source: () => 0,
    engine_set_gate: () => 0,
    engine_stop_speech: () => {
      this.soundUntil = this.clock;
      return 0;
    },
    engine_schedule: (_h: number, _n: number, lead: number) => this.clock + lead,
    engine_telemetry: () => {
      const header = new Float64Array(this.memory.buffer, TELEMETRY, 16).fill(0);
      header[10] = this.clock;
      return TELEMETRY;
    },
    engine_render: (_h: number, n: number) => {
      this.renders++;
      new Float32Array(this.memory.buffer, SAMPLES, n).fill(this.clock < this.soundUntil ? 0.5 : 1e-12);
      this.clock += n / RATE;
      return SAMPLES;
    },
  };
}

type Processor = {
  port: { onmessage(e: { data: ToWorklet }): void };
  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean;
};

let fake: FakeEngine;
let sent: FromWorklet[];
let processor: Processor;

const send = (data: ToWorklet) => processor.port.onmessage({ data });
const word = (end: number): ToWorklet => ({ type: "schedule", gestures: [], segments: [], end, id: 1, replace: true });
/** Plays `seconds` and returns the share of blocks the engine rendered. */
const play = (seconds: number): number => {
  const before = fake.renders;
  const blocks = Math.round((seconds * RATE) / BLOCK);
  for (let i = 0; i < blocks; i++) expect(processor.process([], [[new Float32Array(BLOCK), new Float32Array(BLOCK)]])).toBe(true);
  return (fake.renders - before) / blocks;
};

beforeEach(async () => {
  fake = new FakeEngine();
  sent = [];
  let Ctor!: new (options: unknown) => Processor;
  vi.resetModules();
  vi.stubGlobal("sampleRate", RATE);
  vi.stubGlobal("AudioWorkletProcessor", class {
    port = { postMessage: (m: FromWorklet) => sent.push(m) };
  });
  vi.stubGlobal("registerProcessor", (_name: string, ctor: typeof Ctor) => (Ctor = ctor));
  vi.spyOn(WebAssembly, "Instance").mockImplementation(function () {
    return { exports: fake.exports } as unknown as WebAssembly.Instance;
  });
  await import("./chimera/worklet/processor.ts");
  processor = new Ctor({ processorOptions: { module: null } });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("the voice engine sleeps between words", () => {
  it("stops rendering and reporting after a second of silence", () => {
    fake.soundUntil = 0.5;
    send(word(0.5));
    expect(play(1.4)).toBe(1);
    play(0.2);
    sent.length = 0;
    expect(play(10)).toBe(0);
    expect(sent).toEqual([]);
  });

  it.each<ToWorklet>([
    { type: "body", body: { female: 1, child: 0 } },
    { type: "source", values: { f0: 200 } },
    word(0.5),
    { type: "stopSpeech" },
  ])("renders the very next block after a $type message, then sleeps again", (message) => {
    play(2);
    expect(play(1)).toBe(0);
    send(message);
    expect(play(BLOCK / RATE)).toBe(1);
    expect(play(0.9)).toBe(1);
    play(1);
    expect(play(1)).toBe(0);
  });

  it("stays awake until a word planned for later is over", () => {
    send(word(5));
    expect(play(5)).toBe(1);
    play(0.2);
    expect(play(1)).toBe(0);
  });

  it("stays awake for a queued word when a shorter one follows it", () => {
    send(word(5));
    send({ ...word(0.5), replace: false } as ToWorklet);
    expect(play(5)).toBe(1);
  });

  it("does not wait for a word that a new voice dropped", () => {
    send(word(5));
    play(0.5);
    send({ type: "body", body: { female: 0, child: 1 } });
    play(1.2);
    expect(play(1)).toBe(0);
  });

  it("sleeps after stopSpeech cancels a long planned utterance", () => {
    fake.soundUntil = 5;
    send(word(5));
    play(0.2);
    send({ type: "stopSpeech" });
    play(1.2);
    expect(play(1)).toBe(0);
  });

  it("sleeps after a shorter replacement utterance supersedes a long one", () => {
    fake.soundUntil = 5;
    send(word(5));
    play(0.1);
    fake.soundUntil = 0.4;
    send(word(0.3));
    play(1.5);
    expect(play(1)).toBe(0);
  });

  it("never sleeps after a message that can leave the voice sounding", () => {
    play(2);
    send({ type: "gate", level: 1 });
    send(word(0.5));
    expect(play(10)).toBe(1);
  });
});
