import { chimeraModule } from "../vocal/chimera/wasm/chimera.ts";
import type { BodyMix, Plan, VoiceSource } from "../vocal/chimera/wasm/types.ts";
import type { TelemetryMessage } from "../vocal/chimera/worklet/protocol.ts";
import { unlockIosPlaybackSession } from "../vocal/iosAudio.ts";
import type { VoicePartId } from "./carols.ts";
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

interface RenderJobResult {
  readonly pcm: Float32Array;
  readonly sampleRate: number;
  readonly durationSec: number;
  readonly telemetryHz: number;
  readonly frames: TelemetryMessage[];
}

interface PendingJob {
  readonly resolve: (result: RenderJobResult | null) => void;
  readonly reject: (err: Error) => void;
  readonly onProgress?: (fraction: number) => void;
}

interface WorkerSlot {
  readonly worker: Worker;
  readonly ready: Promise<void>;
  readonly jobs: Map<number, PendingJob>;
}

interface CachedPart {
  readonly buffer: AudioBuffer;
  readonly frames: readonly TelemetryMessage[];
  readonly telemetryHz: number;
  readonly gain: number;
  readonly pan: number;
}

interface CachedChoirRender {
  readonly durationSec: number;
  readonly parts: Readonly<Partial<Record<VoicePartId, CachedPart>>>;
}

interface ActiveSourceNode {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly panner: StereoPannerNode | null;
}

interface ActiveNarration {
  readonly node: ActiveSourceNode;
  readonly part: CachedPart;
  readonly startTime: number;
  readonly endTime: number;
  active: boolean;
}

export interface ChoirAudioEngineDeps {
  readonly createWorker?: () => Worker;
  readonly getWasmModule?: () => WebAssembly.Module;
  readonly unlockIos?: () => void;
  readonly createAudioContext?: () => AudioContext;
}

export class ChoirAudioEngine {
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  readonly sampleRate = SYNTH_SAMPLE_RATE;

  private readonly createWorker: () => Worker;
  private readonly getWasmModule: () => WebAssembly.Module;
  private readonly unlockIos: () => void;
  private readonly createAudioContext: () => AudioContext;

  private master: GainNode | null = null;
  private keepAlive: OscillatorNode | null = null;
  private workers = new Map<WorkerChannel, WorkerSlot>();
  private cache = new Map<string, CachedChoirRender>();
  private narrationCache = new Map<string, CachedPart>();
  private activeNodes: ActiveSourceNode[] = [];
  private activeRender: CachedChoirRender | null = null;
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
  }

  get running(): boolean {
    return !!this.ctx && this.ctx.state === "running";
  }

  get graphReady(): boolean {
    return !!this.master && !!this.analyser;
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
      this.master &&
      this.analyser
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
    if (this.master && this.analyser) return;
    const master = ctx.createGain();
    master.gain.value = 1;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.6;
    master.connect(ctx.destination);
    master.connect(analyser);
    this.master = master;
    this.analyser = analyser;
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

  private abortWorkers(channels: readonly WorkerChannel[]): void {
    for (const channel of channels) {
      const slot = this.workers.get(channel);
      if (!slot || slot.jobs.size === 0) continue;
      slot.worker.onmessage = null;
      slot.worker.onerror = null;
      this.workers.delete(channel);
      slot.worker.terminate();
      for (const pending of slot.jobs.values()) {
        pending.resolve(null);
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
    const jobs = new Map<number, PendingJob>();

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
      if (msg.type === "progress") {
        jobs.get(msg.jobId)?.onProgress?.(msg.fraction);
        return;
      }
      if (msg.type === "done") {
        const pending = jobs.get(msg.jobId);
        if (pending) {
          jobs.delete(msg.jobId);
          pending.resolve({
            pcm: msg.pcm,
            sampleRate: msg.sampleRate,
            durationSec: msg.durationSec,
            telemetryHz: msg.telemetryHz,
            frames: msg.frames,
          });
        }
        return;
      }
      if (msg.type === "error") {
        const err = new Error(msg.message);
        if (msg.jobId !== undefined) {
          const pending = jobs.get(msg.jobId);
          if (pending) {
            jobs.delete(msg.jobId);
            pending.reject(err);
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
      for (const pending of jobs.values()) {
        pending.reject(err);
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

  private async renderOnChannel(
    channel: WorkerChannel,
    spec: ChoirPartSchedule,
    isCurrent: () => boolean,
    onProgress?: (fraction: number) => void,
  ): Promise<RenderJobResult | null> {
    const slot = this.getWorker(channel);
    await slot.ready;
    if (!isCurrent() || this.workers.get(channel) !== slot) {
      return null;
    }
    const jobId = ++this.nextJobId;
    const durationSec = Math.max(0.2, spec.plan.end);

    return new Promise<RenderJobResult | null>((resolve, reject) => {
      slot.jobs.set(jobId, { resolve, reject, onProgress });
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
        durationSec,
        telemetryHz: TELEMETRY_HZ,
      };
      slot.worker.postMessage(msg);
    });
  }

  private stopActiveSources(): void {
    for (const node of this.activeNodes) {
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
    this.activeNodes = [];
    this.playbackActive = false;
    this.activeRender = null;
  }

  private stopActiveNarration(): void {
    const current = this.activeNarration;
    if (!current) return;
    current.active = false;
    try {
      current.node.source.onended = null;
      current.node.source.stop();
    } catch {
      // already stopped
    }
    try {
      current.node.source.disconnect();
      current.node.gain.disconnect();
      current.node.panner?.disconnect();
    } catch {
      // ignore disconnect errors
    }
    this.activeNarration = null;
  }

  private playCached(
    cached: CachedChoirRender,
    generation: number,
    options?: ChoirPlayOptions,
  ): number {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return 0;

    this.stopActiveSources();

    const startAt = Math.max(
      ctx.currentTime + PLAYBACK_START_LEAD_SEC,
      options?.resolveStartAt?.(ctx) ?? 0,
    );
    const created: ActiveSourceNode[] = [];
    let longestSource: AudioBufferSourceNode | null = null;
    let longestDuration = -1;

    for (const part of VOICE_PARTS) {
      const partData = cached.parts[part];
      if (!partData) continue;

      const source = ctx.createBufferSource();
      source.buffer = partData.buffer;

      const gain = ctx.createGain();
      gain.gain.value = partData.gain;

      const panner =
        typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.value = partData.pan;
        source.connect(gain);
        gain.connect(panner);
        panner.connect(master);
      } else {
        source.connect(gain);
        gain.connect(master);
      }

      source.start(startAt);
      created.push({ source, gain, panner });

      if (partData.buffer.duration > longestDuration) {
        longestDuration = partData.buffer.duration;
        longestSource = source;
      }
    }

    this.activeNodes = created;
    this.activeRender = cached;
    this.playbackStartTime = startAt;
    this.playbackDuration = cached.durationSec;
    this.playbackActive = created.length > 0;

    if (longestSource) {
      longestSource.onended = () => {
        if (this.renderGeneration !== generation) return;
        this.playbackActive = false;
      };
    }

    options?.onScheduled?.(startAt, cached.durationSec);
    return startAt;
  }

  private async synthesizeChoir(
    cacheKey: string,
    specs: Readonly<Partial<Record<VoicePartId, ChoirPartSchedule>>>,
    gen: number,
    onProgress?: (pct: number) => void,
  ): Promise<CachedChoirRender | null> {
    if (!this.ctx || !this.master || this.ctx.state !== "running") {
      await this.start();
    }
    if (gen !== this.renderGeneration || !this.ctx) {
      return null;
    }

    const cached = this.cache.get(cacheKey);
    if (cached) {
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, cached);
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

    const progressByPart = new Map<VoicePartId, number>();
    for (const [part] of entries) {
      progressByPart.set(part, 0);
    }

    const emitProgress = () => {
      if (gen !== this.renderGeneration || !onProgress) return;
      let sum = 0;
      for (const value of progressByPart.values()) {
        sum += value;
      }
      onProgress(sum / entries.length);
    };

    let rendered: ReadonlyArray<
      readonly [VoicePartId, ChoirPartSchedule, RenderJobResult | null]
    >;
    try {
      rendered = await Promise.all(
        entries.map(async ([part, spec]) => {
          const result = await this.renderOnChannel(
            part,
            spec,
            () => gen === this.renderGeneration,
            (fraction) => {
              progressByPart.set(part, fraction);
              emitProgress();
            },
          );
          if (result !== null) {
            progressByPart.set(part, 1);
            emitProgress();
          }
          return [part, spec, result] as const;
        }),
      );
    } catch (err) {
      if (gen === this.renderGeneration) {
        this.abortChoirWorkers();
      }
      throw err;
    }

    if (gen !== this.renderGeneration || !this.ctx) {
      return null;
    }

    const parts: Partial<Record<VoicePartId, CachedPart>> = {};
    let maxDuration = 0;

    for (const [part, spec, result] of rendered) {
      if (result === null) {
        return null;
      }
      const buffer = this.ctx.createBuffer(1, result.pcm.length, result.sampleRate);
      buffer.getChannelData(0).set(result.pcm);
      parts[part] = {
        buffer,
        frames: result.frames,
        telemetryHz: result.telemetryHz,
        gain: spec.gain,
        pan: spec.pan,
      };
      maxDuration = Math.max(maxDuration, result.durationSec);
    }

    const entry: CachedChoirRender = {
      durationSec: maxDuration,
      parts,
    };

    this.cache.set(cacheKey, entry);
    if (this.cache.size > MAX_RENDER_CACHE) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }

    return entry;
  }

  async renderAndPlayNarration(
    cacheKey: string,
    spec: ChoirPartSchedule,
    options?: { readonly startAt?: number },
  ): Promise<{ durationSec: number; startAt: number; endAt: number }> {
    const gen = ++this.narrationGeneration;
    this.stopActiveNarration();
    this.abortNarrationWorker();

    if (!this.ctx || !this.master || this.ctx.state !== "running") {
      await this.start();
    }
    if (gen !== this.narrationGeneration || !this.ctx || !this.master) {
      return { durationSec: 0, startAt: 0, endAt: 0 };
    }

    let part = this.narrationCache.get(cacheKey);
    if (part) {
      this.narrationCache.delete(cacheKey);
      this.narrationCache.set(cacheKey, part);
    } else {
      const result = await this.renderOnChannel(
        "narrator",
        spec,
        () => gen === this.narrationGeneration,
      );
      if (gen !== this.narrationGeneration || !this.ctx || !this.master || result === null) {
        return { durationSec: 0, startAt: 0, endAt: 0 };
      }

      const buffer = this.ctx.createBuffer(1, result.pcm.length, result.sampleRate);
      buffer.getChannelData(0).set(result.pcm);
      part = {
        buffer,
        frames: result.frames,
        telemetryHz: result.telemetryHz,
        gain: spec.gain,
        pan: 0,
      };
      this.narrationCache.set(cacheKey, part);
      if (this.narrationCache.size > MAX_RENDER_CACHE) {
        const oldest = this.narrationCache.keys().next().value;
        if (oldest !== undefined) this.narrationCache.delete(oldest);
      }
    }

    const ctx = this.ctx;
    const master = this.master;
    const startAt = Math.max(ctx.currentTime + PLAYBACK_START_LEAD_SEC, options?.startAt ?? 0);
    const source = ctx.createBufferSource();
    source.buffer = part.buffer;

    const gain = ctx.createGain();
    gain.gain.value = part.gain;

    source.connect(gain);
    gain.connect(master);
    source.start(startAt);

    const durationSec = part.buffer.duration;
    const endAt = startAt + durationSec;
    const activeEntry: ActiveNarration = {
      node: { source, gain, panner: null },
      part,
      startTime: startAt,
      endTime: endAt,
      active: true,
    };
    this.activeNarration = activeEntry;

    source.onended = () => {
      if (this.narrationGeneration !== gen) return;
      activeEntry.active = false;
    };

    return { durationSec, startAt, endAt };
  }

  async prepareChoir(
    cacheKey: string,
    specs: Readonly<Partial<Record<VoicePartId, ChoirPartSchedule>>>,
    onProgress?: (pct: number) => void,
  ): Promise<{ durationSec: number }> {
    const gen = ++this.renderGeneration;
    this.abortChoirWorkers();
    this.stopActiveSources();

    const entry = await this.synthesizeChoir(cacheKey, specs, gen, onProgress);
    if (!entry || gen !== this.renderGeneration) {
      return { durationSec: 0 };
    }
    return { durationSec: entry.durationSec };
  }

  playPreparedChoir(
    cacheKey: string,
    options?: ChoirPlayOptions,
  ): { durationSec: number; startAt: number } {
    if (!this.ctx || !this.master) {
      return { durationSec: 0, startAt: 0 };
    }
    const cached = this.cache.get(cacheKey);
    if (!cached) {
      return { durationSec: 0, startAt: 0 };
    }
    this.cache.delete(cacheKey);
    this.cache.set(cacheKey, cached);
    const startAt = this.playCached(cached, this.renderGeneration, options);
    return { durationSec: cached.durationSec, startAt };
  }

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

    const entry = await this.synthesizeChoir(cacheKey, specs, gen, onProgress);
    if (!entry || gen !== this.renderGeneration) {
      return { durationSec: 0, startAt: 0 };
    }

    const startAt = this.playCached(entry, gen, options);
    return { durationSec: entry.durationSec, startAt };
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
      const frames = narration.part.frames;
      if (frames.length === 0) return null;
      const index = Math.floor(
        (this.ctx.currentTime - narration.startTime) * narration.part.telemetryHz,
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

export const choirAudio = new ChoirAudioEngine();
