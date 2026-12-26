/**
 * Main-thread side of the audio engine: AudioContext + worklet node + analyser, coalesced
 * parameter messages (at most one per animation frame per kind) and telemetry fan-out.
 */
import workletUrl from "../worklet/processor.ts?worker&url";
import { chimeraModule } from "../wasm/chimera.ts";
import type { ToWorklet, FromWorklet, TelemetryMessage } from "../worklet/protocol.ts";
import type { BodyMix } from "../wasm/types.ts";
import type { VoiceSource } from "../wasm/types.ts";
import { unlockIosPlaybackSession } from "../../iosAudio.ts";

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor {
  const w = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext || w.webkitAudioContext!;
}

type Listener = (t: TelemetryMessage) => void;

/**
 * A higher sample rate costs more and adds nothing one could hear, so the voice never runs above 48 kHz
 * (the browser resamples for a faster sound device). A device that cannot keep up at 48 gets 36 kHz: a
 * third less work and nearly the same sound. Below 35.5 kHz the child's voice can become unstable and roar.
 */
const FULL_RATE = 48000;
const LIGHT_RATE = 36000;
/** Seconds of sound that may go missing around a word before the voice changes to the light rate. */
const MAX_LOST_S = 0.1;
/**
 * Share of the audio thread's time the voice takes at the full rate from which on the light one comes late
 * too. Chromium drops what comes late, and then more of a word gets lost at the light rate than at the full one.
 */
const MAX_LOAD = 1.35;

/** Open the sound at the full or the light rate. A browser that refuses it uses its own. */
function openContext(light: boolean): AudioContext {
  const open = (o?: AudioContextOptions) => new (audioContextCtor())({ latencyHint: "interactive", ...o });
  try {
    // Computing 50 ms ahead (Chromium does, others ignore it) keeps a short delay from being heard.
    if (light) return open({ latencyHint: 0.05, sampleRate: LIGHT_RATE });
    const ctx = open();
    const sampleRate = Math.min(FULL_RATE, Math.max(LIGHT_RATE, ctx.sampleRate));
    if (sampleRate === ctx.sampleRate) return ctx;
    void ctx.close();
    return open({ sampleRate });
  } catch {
    return open();
  }
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  analyser: AnalyserNode | null = null;
  private master: GainNode | null = null;
  latest: TelemetryMessage | null = null;
  sampleRate = 48000;
  private listeners = new Set<Listener>();
  private pendingSource: Partial<VoiceSource> | null = null;
  private flushScheduled = false;
  private speakId = 0;
  /** In-flight graph build so concurrent start() calls share one worklet load. */
  private startPromise: Promise<void> | null = null;
  /** This output runs at the light rate. */
  private light = false;
  /** An output at the light rate, opened beside this one after a word broke up. */
  private next: AudioEngine | null = null;

  get running(): boolean {
    return !!this.ctx && this.ctx.state === "running";
  }

  /** True once the AudioWorklet graph is connected (prime alone is not enough). */
  get graphReady(): boolean {
    return !!this.node;
  }

  /** Seconds of sound that did not come in time so far. Only Chromium counts the blocks it left out. */
  private lost(): number {
    const { currentTime, playbackStats } = this.ctx as AudioContext & { playbackStats?: { underrunDuration: number } };
    return performance.now() / 1000 - currentTime + (playbackStats?.underrunDuration ?? 0);
  }

  /**
   * After a word that broke up at the full rate, open an output at the light rate. It may start late, or
   * never (seen in WebKit on Linux), so this one speaks on until a word finds the other one running.
   */
  private checkWord(lostBefore: number, load: number): void {
    if (this.light || this.next || this.lost() - lostBefore < MAX_LOST_S) return;
    if (load > MAX_LOAD && /Chrome\//.test(navigator.userAgent)) return;
    const next = new AudioEngine();
    next.light = true;
    this.next = next;
    void next.start().catch(() => {
      if (this.next === next) this.next = null;
      next.close();
    });
  }

  private close(): void {
    try {
      this.keepAlive?.stop();
    } catch {
      // already stopped or never started
    }
    this.keepAlive = null;
    void this.ctx?.close();
    this.ctx = null;
  }

  private takeOver({ ctx, node, analyser, master, keepAlive, sampleRate, light }: AudioEngine): void {
    node!.port.onmessage = this.node!.port.onmessage;
    void this.ctx!.close();
    Object.assign(this, { ctx, node, analyser, master, keepAlive, sampleRate, light, next: null });
  }

  /**
   * Open AudioContext and unlock the destination synchronously during a user gesture.
   * WebKit (esp. iOS Safari) can report state "running" with a muted destination if the
   * first resume/BufferSource happen after an await (e.g. audioWorklet.addModule).
   * Also claims navigator.audioSession "playback" so the Ring/Silent switch does not mute
   * Web Audio (Safari 17+); see demo/vocal/iosAudio.ts.
   * Safe to call repeatedly from pointer/key handlers.
   */
  prime(): void {
    // Must run inside the gesture turn, before any await.
    unlockIosPlaybackSession();
    this.next?.prime(); // Safari may let it run only from the next tap on.
    if (!this.ctx) {
      this.ctx = openContext(this.light);
      this.sampleRate = this.ctx.sampleRate;
    }
    this.unlockOutput(this.ctx, this.master ?? this.ctx.destination);
    this.ensureKeepAlive(this.ctx);
  }

  /** Best-effort speaker unlock: short near-silent buffer through `dest` + resume (no await). */
  private unlockOutput(ctx: AudioContext, dest: AudioNode): void {
    try {
      // Non-zero samples: some WebKit builds ignore an all-zero buffer as "not playing".
      const n = Math.max(1, Math.floor(ctx.sampleRate * 0.02));
      const buf = ctx.createBuffer(1, n, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.sin((2 * Math.PI * 880 * i) / ctx.sampleRate) * 0.0008;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(dest);
      src.start(0);
    } catch {
      // unlock is best-effort; resume below still matters
    }
    ctx.resume().catch(() => {}); // Firefox rejects it if the output closes meanwhile
  }

  /** Keep a near-silent oscillator running so iOS does not tear down the media session. */
  private keepAlive: OscillatorNode | null = null;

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
    // Always prime first so a Speak click unlocks before any await yields the gesture.
    this.prime();
    // It says "running" before its sound device is.
    if (this.next?.running && this.next.graphReady && this.next.ctx!.currentTime > 0.1) this.takeOver(this.next);
    const ctx = this.ctx!;
    if (this.node) {
      this.unlockOutput(ctx, this.master ?? ctx.destination);
      await ctx.resume();
      return;
    }
    if (this.startPromise) return this.startPromise;
    this.startPromise = this.buildGraph(ctx);
    try {
      await this.startPromise;
    } catch (err) {
      this.startPromise = null;
      throw err;
    }
  }

  private async buildGraph(ctx: AudioContext): Promise<void> {
    await ctx.audioWorklet.addModule(workletUrl);
    // the worklet instantiates the engine from the module compiled at startup (main.tsx)
    const node = new AudioWorkletNode(ctx, "chimera", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { module: chimeraModule() } });
    this.node = node;
    const master = ctx.createGain();
    // Demo default: a bit hotter than Chimera's 0.8 so short nonce words are obvious on laptop speakers.
    master.gain.value = 1;
    this.master = master;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.6;
    this.analyser = analyser;
    // Attach the port handler immediately so nothing the worklet sends at startup is dropped.
    node.port.onmessage = (e: MessageEvent<FromWorklet>) => {
      const m = e.data;
      if (m.type === "telemetry") {
        this.latest = m;
        for (const l of this.listeners) l(m);
      } else if (m.type === "error") {
        console.error("worklet:", m.message);
      }
    };
    node.connect(master);
    master.connect(ctx.destination);
    master.connect(analyser);
    // Re-unlock through the real output chain after the gesture turn may have ended.
    this.unlockOutput(ctx, master);
    await ctx.resume();
  }

  onTelemetry(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /** Send a gestural plan (times relative to now). Returns the request id. */
  schedule(plan: { gestures: import("../wasm/types.ts").Gesture[]; segments: import("../wasm/types.ts").PlannedSegment[]; end: number }, replace = true): number {
    const id = ++this.speakId;
    // Counted from 0.1 s into the word on: a sound device that is slow to start has not lost anything.
    const from = this.ctx!.currentTime + 0.1;
    let lost = Infinity;
    let load = 0;
    let reports = 0;
    // A pause by the browser (a call, another app) says nothing about this device.
    this.ctx!.onstatechange = () => { lost = Infinity; };
    const off = this.onTelemetry((m) => {
      if (this.ctx!.currentTime < from) return;
      if (!reports++) lost = this.lost();
      load += m.load;
    });
    const check = () => {
      if (id === this.speakId) this.checkWord(lost, load / reports);
    };
    setTimeout(() => {
      off();
      check();
    }, 1000 * (plan.end + 0.3));
    setTimeout(check, 1000 * (plan.end + 1.3)); // Chromium renews its count once a second
    this.send({ type: "schedule", gestures: plan.gestures, segments: plan.segments, end: plan.end, id, replace });
    return id;
  }

  stopSpeech(): void {
    this.send({ type: "stopSpeech" });
  }

  private send(m: ToWorklet): void {
    this.node?.port.postMessage(m);
  }

  setVolume(v: number): void {
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  setBody(body: BodyMix): void {
    this.send({ type: "body", body });
  }

  setSource(values: Partial<VoiceSource>): void {
    this.pendingSource = { ...(this.pendingSource ?? {}), ...values };
    this.scheduleFlush();
  }

  private scheduleFlush(): void {
    if (this.flushScheduled) return;
    this.flushScheduled = true;
    const flush = () => {
      this.flushScheduled = false;
      if (this.pendingSource) {
        this.send({ type: "source", values: this.pendingSource });
        this.pendingSource = null;
      }
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(flush);
    else setTimeout(flush, 16);
  }
}

export const engine = new AudioEngine();
