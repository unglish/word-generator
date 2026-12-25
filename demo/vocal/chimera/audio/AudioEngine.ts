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
/** The test run, in seconds of silence. The first readings only warm the engine up. */
const TEST_S = 0.5;
const WARM_UP_S = 0.2;
/** Share of the audio thread's time that silence may take at 48 kHz. From about 0.8, words break up. */
const MAX_LOAD = 0.6;

/** Open the sound at a rate the voice can run at here. A browser that refuses it uses its own. */
function openContext(slow: boolean): AudioContext {
  const open = (o?: AudioContextOptions) => new (audioContextCtor())({ latencyHint: "interactive", ...o });
  try {
    // Computing 50 ms ahead (Chromium does, others ignore it) keeps a short delay from being heard.
    if (slow) return open({ latencyHint: 0.05, sampleRate: LIGHT_RATE });
    const ctx = open();
    const sampleRate = Math.min(FULL_RATE, Math.max(LIGHT_RATE, ctx.sampleRate));
    if (sampleRate === ctx.sampleRate) return ctx;
    void ctx.close();
    return open({ sampleRate });
  } catch {
    return open();
  }
}

/** The voice in this context. The worklet instantiates the engine from the module compiled at startup. */
async function voiceNode(ctx: BaseAudioContext): Promise<AudioWorkletNode> {
  await ctx.audioWorklet.addModule(workletUrl);
  return new AudioWorkletNode(ctx, "chimera", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { module: chimeraModule() } });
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
  /** This device cannot run the voice at the full rate, or the test run is not over yet. */
  private slow = false;
  /** The sound was opened at the light rate. */
  private light = false;

  get running(): boolean {
    return !!this.ctx && this.ctx.state === "running";
  }

  /** True once the AudioWorklet graph is connected (prime alone is not enough). */
  get graphReady(): boolean {
    return !!this.node;
  }

  /**
   * Find out whether this device can run the voice at the full rate, with a short silent run on a
   * thread of its own that needs no tap. Call it before a tap can reach prime(), which opens the sound
   * at once and cannot wait for the answer. Until the answer is known, a tap gets the light rate: it
   * sounds nearly the same, while too high a rate would break the voice for the whole visit. If no
   * word has asked for the voice by then, the next tap on a fast device opens the sound again.
   */
  async testSpeed(): Promise<void> {
    this.slow = true;
    let lowest = Infinity;
    try {
      // A browser gives a tab in the background so little time that every device looks slow.
      if (document.hidden) await new Promise((shown) => document.addEventListener("visibilitychange", shown, { once: true }));
      const ctx = new OfflineAudioContext(1, TEST_S * FULL_RATE, FULL_RATE);
      const node = await voiceNode(ctx);
      node.port.onmessage = ({ data }: MessageEvent<FromWorklet>) => {
        if (data.type !== "telemetry" || data.t.clock < WARM_UP_S) return;
        // The lowest reading counts: a busy moment can only make the device look slower than it is.
        lowest = Math.min(lowest, data.load);
        this.slow = lowest > MAX_LOAD;
      };
      node.connect(ctx.destination);
      await ctx.startRendering();
    } catch {
      // This browser cannot do the run.
    }
    if (lowest === Infinity) this.slow = false;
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
    if (this.ctx && this.light && !this.slow && !this.startPromise) {
      // An early tap opened it before the test run was over, and this device is fast. Nothing has played yet.
      void this.ctx.close();
      this.ctx = this.keepAlive = null;
    }
    if (!this.ctx) {
      this.light = this.slow;
      this.ctx = openContext(this.slow);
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
    void ctx.resume();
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
    const node = await voiceNode(ctx);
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
    // With the longer buffer, one block is lost just after the sound opens. The first word starts after that.
    const lead = id === 1 && (this.ctx?.baseLatency ?? 0) > 0.03 ? 0.15 : undefined;
    this.send({ type: "schedule", gestures: plan.gestures, segments: plan.segments, end: plan.end, id, replace, lead });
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
