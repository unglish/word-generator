import { chimeraModule } from "../vocal/chimera/wasm/chimera.ts";
import type { BodyMix, Plan, VoiceSource } from "../vocal/chimera/wasm/types.ts";
import type { TelemetryMessage } from "../vocal/chimera/worklet/protocol.ts";
import { unlockIosPlaybackSession } from "../vocal/iosAudio.ts";
import type { VoicePartId } from "./carols.ts";
import {
  nextSegment,
  PartStream,
  segmentEnd,
  segmentSamples,
  whenAll,
  type Segment,
  type TelemetrySource,
} from "./choirStream.ts";
import type { FromSynthWorker, ToSynthWorker } from "./synthWorker.ts";
import SynthWorker from "./synthWorker.ts?worker";

export const SYNTH_SAMPLE_RATE = 32000;
export const TELEMETRY_HZ = 30;

const VOICE_PARTS: readonly VoicePartId[] = ["treble", "lead", "bass"];
type WorkerChannel = VoicePartId | "narrator";
const ALL_WORKER_CHANNELS: readonly WorkerChannel[] = [...VOICE_PARTS, "narrator"];
const MAX_RENDER_CACHE = 6;
const PLAYBACK_START_LEAD_SEC = 0.04;
const AUTOPLAY_UNLOCK_TIMEOUT_MS = 120;

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor {
  const w = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext || w.webkitAudioContext!;
}

export interface ChoirPartSchedule {
  readonly plan: Plan;
  readonly body: BodyMix;
  readonly source: Partial<VoiceSource>;
  readonly gain: number;
  readonly pan: number;
}

export interface ChoirPlayOptions {
  readonly resolveStartAt?: (ctx: AudioContext) => number;
  readonly onScheduled?: (startAt: number, durationSec: number) => void;
}

interface WorkerSlot {
  readonly worker: Worker;
  readonly ready: Promise<void>;
  readonly jobs: Map<number, PartStream>;
}

interface ChoirVoice {
  readonly part: VoicePartId;
  readonly stream: PartStream;
  readonly gain: number;
  readonly pan: number;
}

/** a song's voices, rendered or still rendering */
interface ChoirRender {
  readonly key: string;
  readonly generation: number;
  readonly durationSec: number;
  readonly voices: readonly ChoirVoice[];
}

interface PlayingChoir {
  readonly durationSec: number;
  readonly parts: Readonly<Partial<Record<VoicePartId, TelemetrySource>>>;
}

interface ActiveSourceNode {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly panner: StereoPannerNode | null;
}

interface ActiveNarration {
  readonly nodes: ActiveSourceNode[];
  readonly voice: TelemetrySource;
  readonly startTime: number;
  readonly endTime: number;
  active: boolean;
}

export interface ChoirAudioEngineDeps {
  readonly createWorker?: () => Worker;
  readonly getWasmModule?: () => WebAssembly.Module;
  readonly unlockIos?: () => void;
  readonly createAudioContext?: () => AudioContext;
  /** milliseconds, to measure how fast the workers render */
  readonly now?: () => number;
}

export class ChoirAudioEngine {
  ctx: AudioContext | null = null;
  readonly sampleRate = SYNTH_SAMPLE_RATE;

  private readonly createWorker: () => Worker;
  private readonly getWasmModule: () => WebAssembly.Module;
  private readonly unlockIos: () => void;
  private readonly createAudioContext: () => AudioContext;
  private readonly now: () => number;

  private master: GainNode | null = null;
  private keepAlive: OscillatorNode | null = null;
  private workers = new Map<WorkerChannel, WorkerSlot>();
  /** whole renders, most recently used last */
  private cache = new Map<string, ChoirRender>();
  private narrationCache = new Map<string, PartStream>();
  /** the render prepareChoir started, playable while it finishes */
  private loadingChoir: ChoirRender | null = null;
  private activeNodes: ActiveSourceNode[] = [];
  /** finished streams' audio as one buffer, so a replay copies nothing */
  private wholeBuffers = new WeakMap<PartStream, AudioBuffer>();
  private activeRender: PlayingChoir | null = null;
  private playbackToken = 0;
  private activeNarration: ActiveNarration | null = null;
  private playbackActive = false;
  private playbackStartTime = 0;
  private playbackDuration = 0;
  private renderGeneration = 0;
  private narrationGeneration = 0;
  private nextJobId = 0;
  private needsUnlock = true;
  private lifecycleBound = false;

  constructor(deps: ChoirAudioEngineDeps = {}) {
    this.createWorker = deps.createWorker ?? (() => new SynthWorker());
    this.getWasmModule = deps.getWasmModule ?? (() => chimeraModule());
    this.unlockIos = deps.unlockIos ?? unlockIosPlaybackSession;
    this.createAudioContext =
      deps.createAudioContext ?? (() => new (audioContextCtor())({ latencyHint: "interactive" }));
    this.now = deps.now ?? (() => performance.now());
  }

  get running(): boolean {
    return !!this.ctx && this.ctx.state === "running";
  }

  get graphReady(): boolean {
    return !!this.master;
  }

  get outputNode(): AudioNode | null {
    return this.master;
  }

  private bindLifecycleListeners(): void {
    if (this.lifecycleBound) return;
    this.lifecycleBound = true;
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", () => {
        this.needsUnlock = true;
      });
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("pageshow", () => {
        this.needsUnlock = true;
      });
    }
  }

  prime(): void {
    if (
      this.ctx &&
      this.ctx.state === "running" &&
      !this.needsUnlock &&
      this.master
    ) {
      return;
    }
    this.unlockIos();
    if (!this.ctx) {
      const ctx = this.createAudioContext();
      ctx.addEventListener?.("statechange", () => {
        if (ctx.state !== "running") {
          this.needsUnlock = true;
        }
      });
      this.ctx = ctx;
      this.bindLifecycleListeners();
    }
    this.ensureMasterGraph(this.ctx);
    this.unlockOutput(this.ctx, this.master ?? this.ctx.destination);
    this.ensureKeepAlive(this.ctx);
    this.needsUnlock = this.ctx.state !== "running";
  }

  private ensureMasterGraph(ctx: AudioContext): void {
    if (this.master) return;
    const master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    this.master = master;
  }

  private unlockOutput(ctx: AudioContext, dest: AudioNode): void {
    try {
      const n = Math.max(1, Math.floor(ctx.sampleRate * 0.02));
      const buf = ctx.createBuffer(1, n, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < n; i += 1) {
        data[i] = Math.sin((2 * Math.PI * 880 * i) / ctx.sampleRate) * 0.0008;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(dest);
      src.start(0);
    } catch {
      // unlock is best-effort
    }
    void ctx.resume();
  }

  private ensureKeepAlive(ctx: AudioContext): void {
    if (this.keepAlive) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.00001;
      osc.frequency.value = 20;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.keepAlive = osc;
    } catch {
      // optional
    }
  }

  async start(): Promise<void> {
    this.prime();
    const ctx = this.ctx!;
    if (ctx.state !== "running") {
      await ctx.resume();
    }
    this.needsUnlock = ctx.state !== "running";
  }

  async tryAutoplayUnlock(): Promise<boolean> {
    try {
      if (!this.ctx) {
        const ctx = this.createAudioContext();
        ctx.addEventListener?.("statechange", () => {
          if (ctx.state !== "running") {
            this.needsUnlock = true;
          }
        });
        this.ctx = ctx;
        this.bindLifecycleListeners();
      }
      this.ensureMasterGraph(this.ctx);
      if (this.ctx.state !== "running") {
        let timerId: ReturnType<typeof setTimeout> | null = null;
        const resumePromise = Promise.resolve()
          .then(() => this.ctx!.resume())
          .catch(() => undefined);
        const timeoutPromise = new Promise<void>((resolve) => {
          timerId = setTimeout(resolve, AUTOPLAY_UNLOCK_TIMEOUT_MS);
        });
        await Promise.race([resumePromise, timeoutPromise]);
        if (timerId !== null) {
          clearTimeout(timerId);
        }
      }
      if (this.ctx.state === "running") {
        this.ensureKeepAlive(this.ctx);
        this.needsUnlock = false;
        return true;
      }
      this.needsUnlock = true;
      return false;
    } catch {
      this.needsUnlock = true;
      return false;
    }
  }

  /**
   * Starts every synth worker, which takes over a second, so the first Play
   * does not wait for it. Needs the engine loaded.
   */
  warmWorkers(): void {
    for (const channel of ALL_WORKER_CHANNELS) {
      this.getWorker(channel).ready.catch(() => undefined);
    }
  }

  private abortWorkers(channels: readonly WorkerChannel[]): void {
    for (const channel of channels) {
      const slot = this.workers.get(channel);
      if (!slot || slot.jobs.size === 0) continue;
      slot.worker.onmessage = null;
      slot.worker.onerror = null;
      this.workers.delete(channel);
      slot.worker.terminate();
      for (const stream of slot.jobs.values()) {
        stream.abort();
      }
      slot.jobs.clear();
    }
  }

  private abortChoirWorkers(): void {
    this.abortWorkers(VOICE_PARTS);
  }

  private abortNarrationWorker(): void {
    this.abortWorkers(["narrator"]);
  }

  private getWorker(channel: WorkerChannel): WorkerSlot {
    const existing = this.workers.get(channel);
    if (existing) return existing;

    const worker = this.createWorker();
    const jobs = new Map<number, PartStream>();

    let resolveReady!: () => void;
    let rejectReady!: (err: Error) => void;
    let isReady = false;

    const ready = new Promise<void>((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });

    const slot: WorkerSlot = { worker, ready, jobs };

    worker.onmessage = (event: MessageEvent<FromSynthWorker>) => {
      const msg = event.data;
      if (msg.type === "ready") {
        isReady = true;
        resolveReady();
        return;
      }
      if (msg.type === "chunk") {
        jobs.get(msg.jobId)?.append(msg.pcm, msg.frames, msg.telemetryHz, msg.totalSamples);
        return;
      }
      if (msg.type === "done") {
        const stream = jobs.get(msg.jobId);
        jobs.delete(msg.jobId);
        stream?.finish(msg.pcm, msg.frames, msg.telemetryHz);
        return;
      }
      if (msg.type === "error") {
        const err = new Error(msg.message);
        if (msg.jobId !== undefined) {
          const stream = jobs.get(msg.jobId);
          if (stream) {
            jobs.delete(msg.jobId);
            stream.fail(err);
            return;
          }
        }
        if (!isReady) {
          if (this.workers.get(channel) === slot) {
            this.workers.delete(channel);
          }
          rejectReady(err);
        }
      }
    };

    worker.onerror = (event: ErrorEvent) => {
      const err = new Error(event.message || `Synth worker (${channel}) failed.`);
      if (this.workers.get(channel) === slot) {
        this.workers.delete(channel);
      }
      if (!isReady) {
        rejectReady(err);
      }
      for (const stream of jobs.values()) {
        stream.fail(err);
      }
      jobs.clear();
    };

    this.workers.set(channel, slot);

    const initMsg: ToSynthWorker = {
      type: "init",
      module: this.getWasmModule(),
      sampleRate: SYNTH_SAMPLE_RATE,
    };
    worker.postMessage(initMsg);
    return slot;
  }

  /** Starts a render on the channel's worker and returns its stream. */
  private async renderOnChannel(
    channel: WorkerChannel,
    spec: ChoirPartSchedule,
    isCurrent: () => boolean,
  ): Promise<PartStream | null> {
    const slot = this.getWorker(channel);
    await slot.ready;
    if (!isCurrent() || this.workers.get(channel) !== slot) {
      return null;
    }
    const jobId = ++this.nextJobId;
    const stream = new PartStream(SYNTH_SAMPLE_RATE, TELEMETRY_HZ, this.now);
    slot.jobs.set(jobId, stream);
    const msg: ToSynthWorker = {
      type: "render",
      jobId,
      body: spec.body,
      source: spec.source,
      plan: {
        gestures: spec.plan.gestures.map((g) => ({ ...g, targets: { ...g.targets } })),
        segments: spec.plan.segments,
        end: spec.plan.end,
      },
      durationSec: renderDurationSec(spec),
      telemetryHz: TELEMETRY_HZ,
    };
    slot.worker.postMessage(msg);
    return stream;
  }

  private stopActiveSources(): void {
    this.playbackToken += 1;
    stopNodes(this.activeNodes);
    this.activeNodes = [];
    this.playbackActive = false;
    this.activeRender = null;
  }

  private stopActiveNarration(): void {
    const current = this.activeNarration;
    if (!current) return;
    current.active = false;
    stopNodes(current.nodes);
    this.activeNarration = null;
  }

  /**
   * Plays a stream from `startAt`, scheduling each stretch as it arrives, and
   * calls `onEnded` when the last one ends. Stops scheduling once `isCurrent`
   * turns false.
   */
  private playStream(
    stream: PartStream,
    startAt: number,
    voice: { readonly gain: number; readonly pan: number | null },
    isCurrent: () => boolean,
    nodes: () => ActiveSourceNode[],
    onEnded: () => void,
  ): void {
    let next = 0;
    // An ended segment lets go of its samples.
    const release = (node: ActiveSourceNode) => {
      const playing = nodes();
      const at = playing.indexOf(node);
      if (at >= 0) playing.splice(at, 1);
      stopNodes([node]);
    };
    let unsubscribe = () => {};
    const pump = () => {
      if (!isCurrent()) return unsubscribe();
      for (let segment = nextSegment(next, stream.filled, stream.state === "done"); segment;
        segment = nextSegment(next, stream.filled, stream.state === "done")) {
        const node = this.playSegment(stream, segment, startAt, voice);
        if (node) {
          nodes().push(node);
          node.source.onended = () => {
            release(node);
            if (segment.last) onEnded();
          };
        }
        next = segmentEnd(segment);
        if (segment.last) {
          unsubscribe();
          if (!node) onEnded();
          return;
        }
      }
      if (stream.state === "aborted" || stream.state === "failed") {
        unsubscribe();
        if (stream.error) console.error(stream.error);
        onEnded();
      }
    };
    unsubscribe = stream.subscribe(pump);
    pump();
  }

  /** Schedules one segment, or as much of it as is still to come; null if it has all passed. */
  private playSegment(
    stream: PartStream,
    segment: Segment,
    startAt: number,
    voice: { readonly gain: number; readonly pan: number | null },
  ): ActiveSourceNode | null {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return null;
    const buffer = this.segmentBuffer(ctx, stream, segment);
    const when = startAt + segment.from / stream.sampleRate;
    const lateBy = ctx.currentTime - when;
    if (lateBy >= buffer.duration) return null;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = voice.gain;
    source.connect(gain);
    const panner =
      voice.pan !== null && typeof ctx.createStereoPanner === "function"
        ? ctx.createStereoPanner()
        : null;
    if (panner) {
      panner.pan.value = voice.pan!;
      gain.connect(panner);
      panner.connect(master);
    } else {
      gain.connect(master);
    }
    if (lateBy > 0) source.start(ctx.currentTime, lateBy);
    else source.start(when);
    return { source, gain, panner };
  }

  private segmentBuffer(ctx: AudioContext, stream: PartStream, segment: Segment): AudioBuffer {
    const whole = segment.from === 0 && segment.last;
    const kept = whole ? this.wholeBuffers.get(stream) : undefined;
    if (kept) return kept;
    const samples = whole ? stream.pcm.subarray(0, stream.filled) : segmentSamples(stream.pcm, segment);
    const buffer = ctx.createBuffer(1, samples.length, stream.sampleRate);
    buffer.getChannelData(0).set(samples);
    if (whole) this.wholeBuffers.set(stream, buffer);
    return buffer;
  }

  private playChoir(choir: ChoirRender, options?: ChoirPlayOptions): number {
    const ctx = this.ctx;
    if (!ctx || !this.master) return 0;

    this.stopActiveSources();
    const token = this.playbackToken;
    const isCurrent = () => this.playbackToken === token;
    const startAt = Math.max(
      ctx.currentTime + PLAYBACK_START_LEAD_SEC,
      options?.resolveStartAt?.(ctx) ?? 0,
    );

    const parts: Partial<Record<VoicePartId, TelemetrySource>> = {};
    for (const voice of choir.voices) parts[voice.part] = voice.stream;
    this.activeRender = { durationSec: choir.durationSec, parts };
    this.playbackStartTime = startAt;
    this.playbackDuration = choir.durationSec;
    this.playbackActive = choir.voices.length > 0;

    let playing = choir.voices.length;
    for (const voice of choir.voices) {
      this.playStream(voice.stream, startAt, voice, isCurrent, () => this.activeNodes, () => {
        playing -= 1;
        if (isCurrent() && playing === 0) this.playbackActive = false;
      });
    }

    options?.onScheduled?.(startAt, choir.durationSec);
    return startAt;
  }

  private remember<T>(cache: Map<string, T>, key: string, value: T): void {
    cache.delete(key);
    cache.set(key, value);
    if (cache.size > MAX_RENDER_CACHE) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
  }

  /**
   * Starts rendering every part, unless the song is cached, and waits until
   * the streams pass `until`. The finished render is cached.
   */
  private async loadChoir(
    cacheKey: string,
    specs: Readonly<Partial<Record<VoicePartId, ChoirPartSchedule>>>,
    gen: number,
    until: "ready" | "done",
    onProgress?: (pct: number) => void,
  ): Promise<ChoirRender | null> {
    if (!this.ctx || !this.master || this.ctx.state !== "running") {
      await this.start();
    }
    if (gen !== this.renderGeneration || !this.ctx) {
      return null;
    }

    const cached = this.cache.get(cacheKey);
    if (cached) {
      this.remember(this.cache, cacheKey, cached);
      onProgress?.(1);
      return cached;
    }

    const entries = VOICE_PARTS.flatMap((part) => {
      const spec = specs[part];
      return spec ? ([[part, spec]] as const) : [];
    });
    if (entries.length === 0) {
      return null;
    }

    const isCurrent = () => gen === this.renderGeneration;
    try {
      const streams = await Promise.all(
        entries.map(([part, spec]) => this.renderOnChannel(part, spec, isCurrent)),
      );
      if (!isCurrent() || streams.some((stream) => stream === null)) {
        return null;
      }
      const voices = entries.map(([part, spec], i) => ({
        part,
        stream: streams[i]!,
        gain: spec.gain,
        pan: spec.pan,
      }));
      const choir: ChoirRender = {
        key: cacheKey,
        generation: gen,
        durationSec: Math.max(...entries.map(([, spec]) => renderDurationSec(spec))),
        voices,
      };
      const all = voices.map((voice) => voice.stream);
      whenAll(all, (stream) => stream.state === "done").then(
        (done) => done && this.remember(this.cache, cacheKey, choir),
        () => undefined,
      );
      this.loadingChoir = choir;

      let shown = 0;
      const passed = await whenAll(
        all,
        until === "ready" ? (stream) => stream.ready() : (stream) => stream.state === "done",
        () => {
          const share = Math.min(
            ...all.map((stream) => (until === "ready" ? stream.readiness() : stream.received())),
          );
          if (share > shown && isCurrent()) {
            shown = share;
            onProgress?.(share);
          }
        },
      );
      return passed && isCurrent() ? choir : null;
    } catch (err) {
      if (isCurrent()) {
        this.abortChoirWorkers();
      }
      throw err;
    }
  }

  async renderAndPlayNarration(
    cacheKey: string,
    spec: ChoirPartSchedule,
    options?: { readonly startAt?: number },
  ): Promise<{ durationSec: number; startAt: number; endAt: number }> {
    const gen = ++this.narrationGeneration;
    const isCurrent = () => gen === this.narrationGeneration;
    const silent = { durationSec: 0, startAt: 0, endAt: 0 };
    this.stopActiveNarration();
    this.abortNarrationWorker();

    if (!this.ctx || !this.master || this.ctx.state !== "running") {
      await this.start();
    }
    if (!isCurrent() || !this.ctx || !this.master) {
      return silent;
    }

    let stream = this.narrationCache.get(cacheKey);
    if (stream) {
      this.remember(this.narrationCache, cacheKey, stream);
    } else {
      const rendering = await this.renderOnChannel("narrator", spec, isCurrent);
      if (!rendering || !(await whenAll([rendering], (s) => s.ready()))) {
        return silent;
      }
      whenAll([rendering], (s) => s.state === "done").then(
        (done) => done && this.remember(this.narrationCache, cacheKey, rendering),
        () => undefined,
      );
      stream = rendering;
    }
    if (!isCurrent() || !this.ctx || !this.master) {
      return silent;
    }

    const startAt = Math.max(this.ctx.currentTime + PLAYBACK_START_LEAD_SEC, options?.startAt ?? 0);
    const durationSec = stream.totalSec;
    const endAt = startAt + durationSec;
    const entry: ActiveNarration = {
      nodes: [],
      voice: stream,
      startTime: startAt,
      endTime: endAt,
      active: true,
    };
    this.activeNarration = entry;
    this.playStream(
      stream,
      startAt,
      { gain: spec.gain, pan: null },
      () => this.activeNarration === entry,
      () => entry.nodes,
      () => {
        entry.active = false;
      },
    );
    return { durationSec, startAt, endAt };
  }

  /**
   * Renders the song until playback can start without catching up with the
   * render, which carries on while it plays.
   */
  async prepareChoir(
    cacheKey: string,
    specs: Readonly<Partial<Record<VoicePartId, ChoirPartSchedule>>>,
    onProgress?: (pct: number) => void,
  ): Promise<{ durationSec: number }> {
    const gen = ++this.renderGeneration;
    this.abortChoirWorkers();
    this.stopActiveSources();

    const choir = await this.loadChoir(cacheKey, specs, gen, "ready", onProgress);
    if (!choir || gen !== this.renderGeneration) {
      return { durationSec: 0 };
    }
    return { durationSec: choir.durationSec };
  }

  playPreparedChoir(
    cacheKey: string,
    options?: ChoirPlayOptions,
  ): { durationSec: number; startAt: number } {
    if (!this.ctx || !this.master) {
      return { durationSec: 0, startAt: 0 };
    }
    const cached = this.cache.get(cacheKey);
    const loading = this.loadingChoir;
    const choir =
      cached ??
      (loading?.key === cacheKey && loading.generation === this.renderGeneration ? loading : null);
    if (!choir) {
      return { durationSec: 0, startAt: 0 };
    }
    if (cached) this.remember(this.cache, cacheKey, cached);
    const startAt = this.playChoir(choir, options);
    return { durationSec: choir.durationSec, startAt };
  }

  /** Renders the whole song, then plays it. */
  async renderAndPlayChoir(
    cacheKey: string,
    specs: Readonly<Partial<Record<VoicePartId, ChoirPartSchedule>>>,
    onProgress?: (pct: number) => void,
    options?: ChoirPlayOptions,
  ): Promise<{ durationSec: number; startAt: number }> {
    const gen = ++this.renderGeneration;
    this.stopNarration();
    this.abortChoirWorkers();
    this.stopActiveSources();

    const choir = await this.loadChoir(cacheKey, specs, gen, "done", onProgress);
    if (!choir || gen !== this.renderGeneration) {
      return { durationSec: 0, startAt: 0 };
    }

    const startAt = this.playChoir(choir, options);
    return { durationSec: choir.durationSec, startAt };
  }

  isNarrating(): boolean {
    if (!this.ctx || !this.activeNarration?.active) return false;
    return this.ctx.currentTime < this.activeNarration.endTime + 0.05;
  }

  narrationEndAt(): number {
    return this.activeNarration?.active ? this.activeNarration.endTime : 0;
  }

  telemetryFor(part: VoicePartId): TelemetryMessage | null {
    if (!this.ctx) return null;

    const narration = this.activeNarration;
    if (
      narration?.active &&
      this.ctx.currentTime >= narration.startTime &&
      this.ctx.currentTime < narration.endTime
    ) {
      if (part !== "lead") return null;
      const frames = narration.voice.frames;
      if (frames.length === 0) return null;
      const index = Math.floor(
        (this.ctx.currentTime - narration.startTime) * narration.voice.telemetryHz,
      );
      if (index < 0 || index >= frames.length) return null;
      return frames[index];
    }

    if (!this.playbackActive || !this.activeRender) return null;
    const partData = this.activeRender.parts[part];
    if (!partData || partData.frames.length === 0) return null;
    const elapsed = this.ctx.currentTime - this.playbackStartTime;
    if (elapsed < 0) return null;
    const index = Math.floor(elapsed * partData.telemetryHz);
    if (index < 0 || index >= partData.frames.length) return null;
    return partData.frames[index];
  }

  isPlaying(): boolean {
    if (!this.ctx || !this.playbackActive) return false;
    return this.ctx.currentTime < this.playbackStartTime + this.playbackDuration + 0.16;
  }

  signedElapsedSec(): number {
    if (!this.ctx || !this.playbackActive) return 0;
    return this.ctx.currentTime - this.playbackStartTime;
  }

  elapsedSec(): number {
    return Math.max(0, this.signedElapsedSec());
  }

  setVolume(value: number): void {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(value, this.ctx.currentTime, 0.02);
    }
  }

  stopNarration(): void {
    this.narrationGeneration += 1;
    this.stopActiveNarration();
    this.abortNarrationWorker();
  }

  stopAll(): void {
    this.renderGeneration += 1;
    this.narrationGeneration += 1;
    this.stopActiveSources();
    this.stopActiveNarration();
    this.abortWorkers(ALL_WORKER_CHANNELS);
  }
}

/** how long a part's render runs, which is how long the song plays */
function renderDurationSec(spec: ChoirPartSchedule): number {
  return Math.max(0.2, spec.plan.end);
}

function stopNodes(nodes: readonly ActiveSourceNode[]): void {
  for (const node of nodes) {
    try {
      node.source.onended = null;
      node.source.stop();
    } catch {
      // already stopped
    }
    try {
      node.source.disconnect();
      node.gain.disconnect();
      node.panner?.disconnect();
    } catch {
      // ignore disconnect errors
    }
  }
}

export const choirAudio = new ChoirAudioEngine();
