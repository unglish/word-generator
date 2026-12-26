/**
 * Nobody can read chimera.wasm in a review, so this test plays it: the page's own audio thread code
 * speaks a short word in each voice. The sound and everything the head is drawn from must match the
 * fingerprints below, which were taken from the author's own build. README.md says how to build the
 * file. After a change that is meant to be heard, listen to it, then copy the new values here.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { FromWorklet, ToWorklet } from "./chimera/worklet/protocol.ts";

const RATE = 48000;
const BLOCK = 128;
/** a hiss, a nasal, a vowel and a stop, spoken fast to keep the test short */
const WORD = { ipa: "ˈsnæp", rate: 1.5 };
/** every sound the page can ask for, American and British; this one is only planned, not spoken */
const ALL_SOUNDS = "ˈpɑ.bɔ.tʰæ.dɛ.kʰeɪ.ɡoʊ.fi.vu.θʊ.ðʌ.sɪ.zə.ʃɝ.ʒɚ.haɪ.tʃaʊ.dʒɔɪ.məm.nən.ŋəŋ.lɒl.ɹɪə.wɛə.jʊə.əʊˌblɪŋk";
/** the voices of main.ts */
const VOICES = {
  male: { body: { female: 0, child: 0 }, f0: 110, sound: "12730bc1c59dbc28", head: "e327f6390bed12d7", plan: "e96c8d567ad7718f" },
  female: { body: { female: 1, child: 0 }, f0: 205, sound: "a58a7da65f12f281", head: "452727c9b5ed3f32", plan: "e15ccf04a514a15a" },
  child: { body: { female: 0, child: 1 }, f0: 260, sound: "560c5930040ea6bb", head: "44884c397f2984dc", plan: "43a861e08be49ad5" },
};

type Processor = {
  port: { onmessage(e: { data: ToWorklet }): void };
  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean;
};

const file = readFileSync(new URL("./chimera/wasm/chimera.wasm", import.meta.url));
let newProcessor: () => Processor;
let sent: FromWorklet[];

/** Every number in `value`, rounded to a millionth, as a short hash. */
const fingerprint = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value, (_key, v) => (typeof v === "number" ? Math.round(v * 1e6) : v))).digest("hex").slice(0, 16);

beforeAll(async () => {
  vi.resetModules(); // another test file in this worker may have loaded processor.ts already
  const { initChimera, chimeraModule } = await import("./chimera/wasm/chimera.ts");
  await initChimera(file);
  vi.stubGlobal("sampleRate", RATE);
  vi.stubGlobal("AudioWorkletProcessor", class {
    port = { postMessage: (m: FromWorklet) => sent.push(m) };
  });
  vi.stubGlobal("registerProcessor", (_name: string, Ctor: new (options: unknown) => Processor) => {
    newProcessor = () => new Ctor({ processorOptions: { module: chimeraModule() } });
  });
  await import("./chimera/worklet/processor.ts");
});

afterAll(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each(Object.entries(VOICES))("sounds and moves as before: %s", async (_name, { body, f0, sound, head }) => {
  const { NEUTRAL, planPhrases, tokenizeIpa } = await import("./chimera/wasm/engine.ts");
  const { VoiceModel } = await import("./chimera/ui/analysis.ts");
  const plan = planPhrases([{ segments: tokenizeIpa(WORD.ipa), intonation: "statement", pause: 0 }], { body, t0: 0, rate: WORD.rate, f0 });

  sent = [];
  const processor = newProcessor();
  const send = (data: ToWorklet) => processor.port.onmessage({ data });
  send({ type: "body", body });
  send({ type: "source", values: { f0 } });
  send({ type: "schedule", gestures: plan.gestures, segments: plan.segments, end: plan.end, id: 1, replace: true });
  const samples: number[] = [];
  for (let t = 0; t < plan.end; t += BLOCK / RATE) {
    const out = new Float32Array(BLOCK);
    processor.process([], [[out]]);
    samples.push(...out);
  }
  send({ type: "stopSpeech" });
  expect(sent.filter((m) => m.type === "error")).toEqual([]);

  const telemetry = sent.flatMap((m) => (m.type === "telemetry" ? [m.t] : []));
  const model = new VoiceModel(body, RATE);
  const drawing = [model.frame(NEUTRAL), model.areas(NEUTRAL), model.transfer(NEUTRAL)];
  model.dispose();
  expect({ sound: fingerprint(samples), head: fingerprint([telemetry, drawing]) }).toEqual({ sound, head });
});

it.each(Object.entries(VOICES))("plans every vowel and consonant as before: %s", async (_name, { body, f0, plan }) => {
  const { planPhrases, tokenizeIpa } = await import("./chimera/wasm/engine.ts");
  const phrase = { segments: tokenizeIpa(ALL_SOUNDS), intonation: "statement" as const, pause: 0 };
  expect(fingerprint(planPhrases([phrase], { body, t0: 0, rate: 1, f0 }))).toBe(plan);
});

it("holds no unused parts, and no folder names of the computer that built it", () => {
  expect(file.length).toBeLessThan(650_000);
  expect(file.toString("latin1")).not.toMatch(/\/(Users|home)\//);
});
