import { fromUtf8, writeGestures } from "../vocal/chimera/wasm/wire.ts";
import type { BodyMix, Plan, VoiceSource } from "../vocal/chimera/wasm/types.ts";
import type { TelemetryMessage } from "../vocal/chimera/worklet/protocol.ts";

export type ToSynthWorker =
  | {
      readonly type: "init";
      readonly module: WebAssembly.Module;
      readonly sampleRate: number;
    }
  | {
      readonly type: "render";
      readonly jobId: number;
      readonly body: BodyMix;
      readonly source: Partial<VoiceSource>;
      readonly plan: Plan;
      readonly durationSec: number;
      readonly telemetryHz: number;
    };

/**
 * A job's audio arrives in order: any number of chunks while it renders, then
 * "done" with the rest. Each carries the samples and telemetry frames made
 * since the one before.
 */
export type FromSynthWorker =
  | { readonly type: "ready" }
  | {
      readonly type: "chunk";
      readonly jobId: number;
      readonly pcm: Float32Array;
      readonly frames: TelemetryMessage[];
      readonly telemetryHz: number;
      /** the length of the whole job's audio, in samples */
      readonly totalSamples: number;
    }
  | {
      readonly type: "done";
      readonly jobId: number;
      readonly pcm: Float32Array;
      readonly sampleRate: number;
      readonly durationSec: number;
      readonly telemetryHz: number;
      readonly frames: TelemetryMessage[];
    }
  | { readonly type: "error"; readonly jobId?: number; readonly message: string };

type Fn = (...args: number[]) => number;
type Exports = { memory: WebAssembly.Memory } & Record<string, Fn>;

interface WorkerScope {
  onmessage: ((event: MessageEvent<ToSynthWorker>) => void) | null;
  postMessage(message: FromSynthWorker, transfer?: Transferable[]): void;
}

const SOURCE_KEYS: readonly string[] = [
  "f0",
  "glide",
  "pressure",
  "breathiness",
  "tension",
  "fry",
  "roughness",
  "vibratoDepth",
  "vibratoRate",
  "drift",
  "voiced",
  "brightness",
];

const QUANTUM = 128;
/** how much audio each chunk carries, so playback can start while the rest renders */
const CHUNK_SEC = 0.5;
const TELE_HEADER = 16;
const MAX_GESTURES = 4000;

const scope = self as unknown as WorkerScope;

let wasmExports: Exports | null = null;
let engineHandle: number | null = null;
let engineSampleRate = 32000;

function humanTelemetry(x: Exports, h: number): TelemetryMessage {
  const ptr = x.engine_telemetry(h);
  const mem = x.memory.buffer;
  const [
    phLen,
    orLen,
    velumPort,
    f0,
    voicing,
    pLung,
    outRms,
    noiseLevel,
    noiseNode,
    gate,
    clock,
    nArtic,
    nPh,
    nOr,
    nScope,
    nActive,
  ] = new Float64Array(mem, ptr, TELE_HEADER);

  const all = new Float64Array(
    mem,
    ptr,
    TELE_HEADER + nArtic + 3 * (nPh + nOr) + 2 * nScope,
  );
  let offset = TELE_HEADER;
  const take = (n: number): Float32Array =>
    Float32Array.from(all.subarray(offset, (offset += n)));

  const artic = take(nArtic);
  const phAreas = take(nPh);
  const orAreas = take(nOr);
  const pressureRms = take(nPh + nOr);
  const flow = take(nPh + nOr);
  const glottalArea = take(nScope);
  const glottalFlow = take(nScope);

  const labels = new Uint8Array(mem, x.engine_tele_labels(h), 4 * 25);
  const active: string[] = [];
  for (let i = 0; i < nActive; i += 1) {
    active.push(fromUtf8(labels.subarray(i * 25 + 1, i * 25 + 1 + labels[i * 25])));
  }

  return {
    type: "telemetry",
    t: {
      artic,
      phAreas,
      orAreas,
      phLen,
      orLen,
      pressureRms,
      flow,
      velumPort,
      glottalArea,
      glottalFlow,
      f0,
      voicing,
      pLung,
      outRms,
      noiseLevel,
      noiseNode,
      gate,
      clock,
      active,
    },
    load: 0,
    body: {
      female: x.engine_body_female(h),
      child: x.engine_body_child(h),
    },
    nPh,
    nOr,
    beatStep: -1,
  };
}

function renderJob(
  msg: Extract<ToSynthWorker, { readonly type: "render" }>,
): void {
  if (!wasmExports || engineHandle === null) {
    scope.postMessage({
      type: "error",
      jobId: msg.jobId,
      message: "Synth worker not initialized.",
    });
    return;
  }

  const x = wasmExports;
  const h = engineHandle;
  const sr = engineSampleRate;

  x.engine_stop_speech(h);
  x.engine_set_body(h, msg.body.female, msg.body.child);

  const values = new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN);
  for (const [key, val] of Object.entries(msg.source)) {
    const idx = SOURCE_KEYS.indexOf(key);
    if (idx >= 0 && val !== undefined) {
      values[idx] = typeof val === "boolean" ? (val ? 1 : 0) : val;
    }
  }
  x.engine_set_source(h);

  const written = writeGestures(x.memory.buffer, x.engine_records(h), msg.plan.gestures, MAX_GESTURES);
  x.engine_schedule(h, written, 0.03, 1);

  const totalSec = Math.max(0.1, msg.durationSec + 0.25);
  const totalSamples = Math.ceil(totalSec * sr);
  const totalQuanta = Math.ceil(totalSamples / QUANTUM);
  const pcm = new Float32Array(totalSamples);

  const targetTeleHz = Math.max(1, msg.telemetryHz);
  const teleStep = Math.max(1, Math.round(sr / (QUANTUM * targetTeleHz)));
  const actualTeleHz = sr / (QUANTUM * teleStep);
  const chunkSamples = Math.round(CHUNK_SEC * sr);
  let frames: TelemetryMessage[] = [];
  let sent = 0;

  for (let q = 0; q < totalQuanta; q += 1) {
    const outOffset = q * QUANTUM;
    const count = Math.min(QUANTUM, totalSamples - outOffset);
    const ptr = x.engine_render(h, QUANTUM);
    const block = new Float32Array(x.memory.buffer, ptr, count);
    for (let i = 0; i < count; i += 1) {
      const sample = block[i];
      pcm[outOffset + i] = Number.isFinite(sample) ? sample : 0;
    }

    if (q % teleStep === 0) {
      frames.push(humanTelemetry(x, h));
    }

    const made = outOffset + count;
    if (made - sent >= chunkSamples && made < totalSamples) {
      const chunk = pcm.slice(sent, made);
      scope.postMessage(
        { type: "chunk", jobId: msg.jobId, pcm: chunk, frames, telemetryHz: actualTeleHz, totalSamples },
        [chunk.buffer],
      );
      sent = made;
      frames = [];
    }
  }

  const rest = pcm.slice(sent);
  scope.postMessage(
    {
      type: "done",
      jobId: msg.jobId,
      pcm: rest,
      sampleRate: sr,
      durationSec: msg.durationSec,
      telemetryHz: actualTeleHz,
      frames,
    },
    [rest.buffer],
  );
}

scope.onmessage = (event: MessageEvent<ToSynthWorker>) => {
  const msg = event.data;
  try {
    if (msg.type === "init") {
      wasmExports = new WebAssembly.Instance(msg.module, {}).exports as unknown as Exports;
      engineSampleRate = msg.sampleRate;
      engineHandle = wasmExports.engine_new(engineSampleRate);
      scope.postMessage({ type: "ready" });
      return;
    }
    if (msg.type === "render") {
      renderJob(msg);
    }
  } catch (err) {
    scope.postMessage({
      type: "error",
      jobId: msg.type === "render" ? msg.jobId : undefined,
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
