import { afterEach, describe, expect, it, vi } from "vitest";
import type { TelemetryMessage } from "../vocal/chimera/worklet/protocol.ts";
import { ChoirAudioEngine, SYNTH_SAMPLE_RATE, type ChoirPartSchedule } from "./choirAudio.ts";
import {
  canStartPlayback,
  canTriggerPlay,
  isCurrentAction,
  resolveRenderOutcome,
} from "./playback.ts";
import type { FromSynthWorker, ToSynthWorker } from "./synthWorker.ts";

class FakeWorker {
  onmessage: ((event: MessageEvent<FromSynthWorker>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly posted: ToSynthWorker[] = [];
  terminated = false;

  postMessage(message: ToSynthWorker): void {
    this.posted.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  emitMessage(data: FromSynthWorker): void {
    this.onmessage?.({ data } as MessageEvent<FromSynthWorker>);
  }
}

class FakeAudioContext {
  state: AudioContextState;
  currentTime = 0;
  sampleRate = SYNTH_SAMPLE_RATE;
  readonly destination = {} as AudioDestinationNode;
  resumeCalls = 0;
  bufferSourceCreations = 0;
  bufferSourceStarts = 0;
  bufferSourceStops = 0;
  readonly bufferSourceStartTimes: number[] = [];
  /** every source started, with the samples it plays */
  readonly started: Array<{ when: number; offset: number; data: Float32Array }> = [];
  private readonly listeners = new Map<string, Set<() => void>>();

  constructor(initialState: AudioContextState = "running") {
    this.state = initialState;
  }

  addEventListener(type: string, listener: () => void): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }

  setState(next: AudioContextState): void {
    this.state = next;
    for (const listener of this.listeners.get("statechange") ?? []) {
      listener();
    }
  }

  resume(): Promise<void> {
    this.resumeCalls += 1;
    this.state = "running";
    return Promise.resolve();
  }

  createGain(): GainNode {
    return {
      gain: { value: 1, setTargetAtTime: () => undefined },
      connect: () => undefined,
      disconnect: () => undefined,
    } as unknown as GainNode;
  }

  createAnalyser(): AnalyserNode {
    return {
      fftSize: 256,
      smoothingTimeConstant: 0.6,
      connect: () => undefined,
      disconnect: () => undefined,
    } as unknown as AnalyserNode;
  }

  createOscillator(): OscillatorNode {
    return {
      frequency: { value: 20 },
      connect: () => undefined,
      start: () => undefined,
      stop: () => undefined,
    } as unknown as OscillatorNode;
  }

  createStereoPanner(): StereoPannerNode {
    return {
      pan: { value: 0 },
      connect: () => undefined,
      disconnect: () => undefined,
    } as unknown as StereoPannerNode;
  }

  createBuffer(_channels: number, length: number, sampleRate: number): AudioBuffer {
    const channel = new Float32Array(length);
    return {
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: () => channel,
    } as unknown as AudioBuffer;
  }

  createBufferSource(): AudioBufferSourceNode {
    this.bufferSourceCreations += 1;
    const source = {
      buffer: null as AudioBuffer | null,
      onended: null,
      connect: () => undefined,
      disconnect: () => undefined,
      start: (when = 0, offset = 0) => {
        this.bufferSourceStarts += 1;
        this.bufferSourceStartTimes.push(when);
        this.started.push({ when, offset, data: source.buffer?.getChannelData(0) ?? new Float32Array(0) });
      },
      stop: () => {
        this.bufferSourceStops += 1;
      },
    };
    return source as unknown as AudioBufferSourceNode;
  }
}

const FAKE_MODULE = {} as WebAssembly.Module;

function makeSpec(endSec = 1.2, f0 = 220): ChoirPartSchedule {
  return {
    plan: {
      gestures: [],
      segments: [],
      end: endSec,
    },
    body: { female: 0, child: 0 },
    source: { f0 },
    gain: 0.8,
    pan: 0,
  };
}

function makeTelemetryFrames(count: number, loadTag: number): TelemetryMessage[] {
  return Array.from({ length: count }, (_, idx) => ({
    type: "telemetry",
    t: {} as TelemetryMessage["t"],
    load: loadTag + idx * 0.001,
    body: { female: 0, child: 0 },
    nPh: 0,
    nOr: 0,
    beatStep: idx,
  }));
}

function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createFakeEventTarget() {
  const listeners = new Map<string, Set<() => void>>();
  return {
    addEventListener(type: string, listener: () => void): void {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    dispatch(type: string): void {
      for (const listener of listeners.get(type) ?? []) {
        listener();
      }
    },
  };
}

const originalDocument = globalThis.document;
const originalWindow = globalThis.window;

afterEach(() => {
  vi.useRealTimers();
  if (originalDocument === undefined) {
    Reflect.deleteProperty(globalThis, "document");
  } else {
    Object.defineProperty(globalThis, "document", {
      value: originalDocument,
      configurable: true,
      writable: true,
    });
  }
  if (originalWindow === undefined) {
    Reflect.deleteProperty(globalThis, "window");
  } else {
    Object.defineProperty(globalThis, "window", {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  }
});

describe("ChoirAudioEngine worker preemption and cancellation", () => {
  it("terminates busy workers on stopAll(), resolves cancelled render with durationSec 0, and skips cache", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const firstRender = engine.renderAndPlayChoir("carol:1", {
      treble: makeSpec(1.5),
      lead: makeSpec(1.5),
    });

    await flushMicrotasks();
    expect(workers).toHaveLength(2);
    workers[0].emitMessage({ type: "ready" });
    workers[1].emitMessage({ type: "ready" });
    await flushMicrotasks();

    expect(workers[0].posted.some((m) => m.type === "render")).toBe(true);
    expect(workers[1].posted.some((m) => m.type === "render")).toBe(true);

    // One part finishes before cancellation; the other stays busy.
    const trebleRenderMsg = workers[0].posted.find((m) => m.type === "render");
    expect(trebleRenderMsg?.type).toBe("render");
    workers[0].emitMessage({
      type: "done",
      jobId: trebleRenderMsg!.type === "render" ? trebleRenderMsg!.jobId : -1,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.5,
      telemetryHz: 30,
      frames: [],
    });
    await flushMicrotasks();

    engine.stopAll();
    const firstResult = await firstRender;

    expect(firstResult).toEqual({ durationSec: 0, startAt: 0 });
    expect(workers[0].terminated).toBe(false);
    expect(workers[1].terminated).toBe(true);

    // Partial output must NOT have been cached: a new render with the same key must run workers again.
    const secondRender = engine.renderAndPlayChoir("carol:1", {
      treble: makeSpec(1.5),
      lead: makeSpec(1.5),
    });
    await flushMicrotasks();
    expect(workers).toHaveLength(3);
    workers[2].emitMessage({ type: "ready" });
    await flushMicrotasks();

    const trebleSecond = workers[0].posted.filter((m) => m.type === "render");
    const leadSecond = workers[2].posted.filter((m) => m.type === "render");
    expect(trebleSecond).toHaveLength(2);
    expect(leadSecond).toHaveLength(1);

    workers[0].emitMessage({
      type: "done",
      jobId: trebleSecond[1].jobId,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.5,
      telemetryHz: 30,
      frames: [],
    });
    workers[2].emitMessage({
      type: "done",
      jobId: leadSecond[0].jobId,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.5,
      telemetryHz: 30,
      frames: [],
    });

    expect(await secondRender).toEqual({ durationSec: 1.5, startAt: 0.04 });
  });

  it("preempts busy workers when a superseding renderAndPlayChoir() starts", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const firstRender = engine.renderAndPlayChoir("carol:old", {
      lead: makeSpec(2.0),
    });
    await flushMicrotasks();
    workers[0].emitMessage({ type: "ready" });
    await flushMicrotasks();
    expect(workers[0].posted.some((m) => m.type === "render")).toBe(true);

    const secondRender = engine.renderAndPlayChoir("carol:new", {
      lead: makeSpec(1.25),
    });

    const firstResult = await firstRender;
    expect(firstResult).toEqual({ durationSec: 0, startAt: 0 });
    expect(workers[0].terminated).toBe(true);

    await flushMicrotasks();
    expect(workers).toHaveLength(2);
    workers[1].emitMessage({ type: "ready" });
    await flushMicrotasks();

    const newMsg = workers[1].posted.find((m) => m.type === "render");
    expect(newMsg?.type).toBe("render");
    workers[1].emitMessage({
      type: "done",
      jobId: newMsg!.type === "render" ? newMsg!.jobId : -1,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.25,
      telemetryHz: 30,
      frames: [],
    });

    expect(await secondRender).toEqual({ durationSec: 1.25, startAt: 0.04 });
  });

  it("prevents posting a render message if stopAll() happens while slot.ready is pending", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const renderPromise = engine.renderAndPlayChoir("carol:pending-ready", {
      lead: makeSpec(1.0),
    });
    await flushMicrotasks();

    expect(workers).toHaveLength(1);
    expect(workers[0].posted.map((m) => m.type)).toEqual(["init"]);

    engine.stopAll();
    workers[0].emitMessage({ type: "ready" });
    await flushMicrotasks();

    expect(await renderPromise).toEqual({ durationSec: 0, startAt: 0 });
    expect(workers[0].posted.map((m) => m.type)).toEqual(["init"]);
    expect(workers[0].terminated).toBe(false);
  });

  it("does not terminate idle workers when stopAll() is called", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const renderPromise = engine.renderAndPlayChoir("carol:idle", {
      lead: makeSpec(1.0),
    });
    await flushMicrotasks();
    workers[0].emitMessage({ type: "ready" });
    await flushMicrotasks();

    const msg = workers[0].posted.find((m) => m.type === "render");
    expect(msg?.type).toBe("render");
    workers[0].emitMessage({
      type: "done",
      jobId: msg!.type === "render" ? msg!.jobId : -1,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.0,
      telemetryHz: 30,
      frames: [],
    });

    expect(await renderPromise).toEqual({ durationSec: 1.0, startAt: 0.04 });

    engine.stopAll();
    expect(workers[0].terminated).toBe(false);
  });

  it("schedules choir sources at resolveStartAt downbeat, fires onScheduled, and reports negative pre-roll via signedElapsedSec()", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    ctx.currentTime = 1.0;

    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    expect(engine.outputNode).toBeNull();

    const scheduledEvents: Array<{ startAt: number; durationSec: number }> = [];
    const downbeatTarget = 2.02;

    const renderPromise = engine.renderAndPlayChoir(
      "carol:downbeat",
      {
        treble: makeSpec(2.0),
        lead: makeSpec(2.0),
      },
      undefined,
      {
        resolveStartAt: () => downbeatTarget,
        onScheduled: (startAt, durationSec) => {
          scheduledEvents.push({ startAt, durationSec });
        },
      },
    );

    await flushMicrotasks();
    workers[0].emitMessage({ type: "ready" });
    workers[1].emitMessage({ type: "ready" });
    await flushMicrotasks();

    const trebleMsg = workers[0].posted.find((m) => m.type === "render");
    const leadMsg = workers[1].posted.find((m) => m.type === "render");
    expect(trebleMsg?.type).toBe("render");
    expect(leadMsg?.type).toBe("render");

    workers[0].emitMessage({
      type: "done",
      jobId: trebleMsg!.type === "render" ? trebleMsg!.jobId : -1,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: [],
    });
    workers[1].emitMessage({
      type: "done",
      jobId: leadMsg!.type === "render" ? leadMsg!.jobId : -1,
      pcm: new Float32Array(320),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: [],
    });

    const result = await renderPromise;
    expect(result).toEqual({ durationSec: 2.0, startAt: downbeatTarget });
    expect(engine.outputNode).not.toBeNull();
    expect(scheduledEvents).toEqual([{ startAt: downbeatTarget, durationSec: 2.0 }]);

    // The last two bufferSource starts belong to treble & lead (first was the prime() unlock pulse at 0).
    expect(ctx.bufferSourceStartTimes.slice(-2)).toEqual([downbeatTarget, downbeatTarget]);

    // During pre-roll before startAt: signedElapsedSec() is negative, elapsedSec() is 0, isPlaying() is true.
    ctx.currentTime = 1.52;
    expect(engine.signedElapsedSec()).toBeCloseTo(-0.5, 6);
    expect(engine.elapsedSec()).toBe(0);
    expect(engine.isPlaying()).toBe(true);

    // After startAt: both elapsed methods advance positively.
    ctx.currentTime = 2.52;
    expect(engine.signedElapsedSec()).toBeCloseTo(0.5, 6);
    expect(engine.elapsedSec()).toBeCloseTo(0.5, 6);
    expect(engine.isPlaying()).toBe(true);

    // Cache hit also honors resolveStartAt and onScheduled.
    const nextDownbeat = 4.02;
    const cachedResult = await engine.renderAndPlayChoir(
      "carol:downbeat",
      {
        treble: makeSpec(2.0),
        lead: makeSpec(2.0),
      },
      undefined,
      {
        resolveStartAt: () => nextDownbeat,
        onScheduled: (startAt, durationSec) => {
          scheduledEvents.push({ startAt, durationSec });
        },
      },
    );
    expect(cachedResult).toEqual({ durationSec: 2.0, startAt: nextDownbeat });
    expect(scheduledEvents).toHaveLength(2);
    expect(scheduledEvents[1]).toEqual({ startAt: nextDownbeat, durationSec: 2.0 });
    expect(ctx.bufferSourceStartTimes.slice(-2)).toEqual([nextDownbeat, nextDownbeat]);
  });
});

describe("ChoirAudioEngine iOS-safe audio priming", () => {
  it("skips redundant unlock buffers while running and unlocked, and re-unlocks after suspension or visibilitychange", async () => {
    const fakeDocument = createFakeEventTarget();
    const fakeWindow = createFakeEventTarget();
    Object.defineProperty(globalThis, "document", {
      value: fakeDocument,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: fakeWindow,
      configurable: true,
      writable: true,
    });

    let unlockIosCalls = 0;
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => new FakeWorker() as unknown as Worker,
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => {
        unlockIosCalls += 1;
      },
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    engine.prime();
    expect(unlockIosCalls).toBe(1);
    expect(ctx.bufferSourceCreations).toBe(1);
    expect(ctx.bufferSourceStarts).toBe(1);
    expect(ctx.resumeCalls).toBe(1);

    // Repeated prime() and start() while running & unlocked do not allocate another buffer source.
    engine.prime();
    await engine.start();
    expect(unlockIosCalls).toBe(1);
    expect(ctx.bufferSourceCreations).toBe(1);
    expect(ctx.bufferSourceStarts).toBe(1);
    expect(ctx.resumeCalls).toBe(1);

    // Context suspension triggers re-unlock on next prime().
    ctx.setState("suspended");
    engine.prime();
    expect(unlockIosCalls).toBe(2);
    expect(ctx.bufferSourceCreations).toBe(2);
    expect(ctx.bufferSourceStarts).toBe(2);
    expect(ctx.resumeCalls).toBe(2);

    // Stable again after unlock.
    engine.prime();
    expect(ctx.bufferSourceCreations).toBe(2);

    // visibilitychange invalidates unlock even when ctx.state stays "running".
    fakeDocument.dispatch("visibilitychange");
    engine.prime();
    expect(unlockIosCalls).toBe(3);
    expect(ctx.bufferSourceCreations).toBe(3);
    expect(ctx.bufferSourceStarts).toBe(3);
    expect(ctx.resumeCalls).toBe(3);
  });

  it("does not double-call unlockOutput during start() when starting from suspended", async () => {
    let unlockIosCalls = 0;
    const ctx = new FakeAudioContext("suspended");
    let resolveResume!: () => void;
    ctx.resume = () => {
      ctx.resumeCalls += 1;
      return new Promise<void>((resolve) => {
        resolveResume = () => {
          ctx.state = "running";
          resolve();
        };
      });
    };

    const engine = new ChoirAudioEngine({
      createWorker: () => new FakeWorker() as unknown as Worker,
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => {
        unlockIosCalls += 1;
      },
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const startPromise = engine.start();
    expect(unlockIosCalls).toBe(1);
    expect(ctx.bufferSourceCreations).toBe(1);
    expect(ctx.bufferSourceStarts).toBe(1);

    resolveResume();
    await startPromise;

    // Now running and unlocked: subsequent prime() is a no-op.
    engine.prime();
    expect(ctx.bufferSourceCreations).toBe(1);
  });
});

describe("Yuletide playback state helpers", () => {
  it("allows playback retry after errors only when the engine API is available", () => {
    expect(canStartPlayback(true, "error")).toBe(true);
    expect(canStartPlayback(false, "error")).toBe(false);
    expect(canStartPlayback(true, "ready")).toBe(true);
    expect(canStartPlayback(true, "singing")).toBe(true);
    expect(canStartPlayback(true, "synthesizing")).toBe(false);
    expect(canStartPlayback(true, "loading")).toBe(false);
    expect(canStartPlayback(false, "ready")).toBe(false);

    expect(canTriggerPlay("loading")).toBe(true);
    expect(canTriggerPlay("ready")).toBe(true);
    expect(canTriggerPlay("singing")).toBe(true);
    expect(canTriggerPlay("error")).toBe(true);
    expect(canTriggerPlay("synthesizing")).toBe(false);
  });

  it("recovers from zero-duration active renders and ignores stale action completions", () => {
    expect(isCurrentAction(5, 5)).toBe(true);
    expect(isCurrentAction(4, 5)).toBe(false);

    expect(resolveRenderOutcome(5, 5, "synthesizing", 0)).toEqual({
      action: "recover-ready",
      status: "Ready to sing. Select Play carol to try again.",
    });
    expect(resolveRenderOutcome(4, 5, "synthesizing", 0)).toEqual({
      action: "ignore",
    });
    expect(resolveRenderOutcome(4, 5, "synthesizing", 3.5)).toEqual({
      action: "ignore",
    });
    expect(resolveRenderOutcome(5, 5, "ready", 3.5)).toEqual({
      action: "ignore",
    });
    expect(resolveRenderOutcome(5, 5, "synthesizing", 3.5)).toEqual({
      action: "play",
      durationSec: 3.5,
    });
    expect(resolveRenderOutcome(5, 5, "synthesizing", 0.4, 0.8)).toEqual({
      action: "play",
      durationSec: 0.8,
    });
  });
});

describe("ChoirAudioEngine solo narration and parallel choir preparation", () => {
  it("runs renderAndPlayNarration and prepareChoir concurrently on separate workers without aborting each other", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const narrationPromise = engine.renderAndPlayNarration("dedication:1", makeSpec(2.0, 111));
    const choirPromise = engine.prepareChoir("carol:parallel", {
      treble: makeSpec(3.0, 333),
      lead: makeSpec(3.0, 222),
      bass: makeSpec(3.0, 144),
    });

    await flushMicrotasks();
    // 1 narrator worker + 3 choir workers spawned concurrently.
    expect(workers).toHaveLength(4);
    for (const worker of workers) {
      expect(worker.terminated).toBe(false);
      worker.emitMessage({ type: "ready" });
    }
    await flushMicrotasks();

    const findByF0 = (f0: number) => {
      const match = workers.find((w) =>
        w.posted.some((m) => m.type === "render" && m.source.f0 === f0),
      );
      expect(match).toBeDefined();
      const msg = match!.posted.find((m) => m.type === "render");
      expect(msg?.type).toBe("render");
      return {
        worker: match!,
        jobId: msg!.type === "render" ? msg!.jobId : -1,
      };
    };

    const narrator = findByF0(111);
    const treble = findByF0(333);
    const lead = findByF0(222);
    const bass = findByF0(144);

    // Complete narration while all 3 choir workers remain busy.
    narrator.worker.emitMessage({
      type: "done",
      jobId: narrator.jobId,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: makeTelemetryFrames(60, 0.1),
    });

    const narrationResult = await narrationPromise;
    expect(narrationResult).toEqual({ durationSec: 2.0, startAt: 0.04, endAt: 2.04 });
    expect(engine.isNarrating()).toBe(true);
    expect(engine.narrationEndAt()).toBeCloseTo(2.04, 6);
    expect(engine.isPlaying()).toBe(false);
    expect(treble.worker.terminated).toBe(false);
    expect(lead.worker.terminated).toBe(false);
    expect(bass.worker.terminated).toBe(false);

    // Complete choir preparation; narration remains active and choir has not started yet.
    for (const [idx, entry] of [treble, lead, bass].entries()) {
      entry.worker.emitMessage({
        type: "done",
        jobId: entry.jobId,
        pcm: new Float32Array(SYNTH_SAMPLE_RATE * 3),
        sampleRate: SYNTH_SAMPLE_RATE,
        durationSec: 3.0,
        telemetryHz: 30,
        frames: makeTelemetryFrames(90, 0.2 * (idx + 1)),
      });
    }

    const prepResult = await choirPromise;
    expect(prepResult).toEqual({ durationSec: 3.0 });
    expect(engine.isNarrating()).toBe(true);
    expect(engine.isPlaying()).toBe(false);
  });

  it("routes telemetryFor() to lead-only narration frames during narration, null during count-in, and 3-part choir frames after startAt", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const narrationFrames = makeTelemetryFrames(30, 0.1);
    const trebleFrames = makeTelemetryFrames(60, 0.2);
    const leadFrames = makeTelemetryFrames(60, 0.3);
    const bassFrames = makeTelemetryFrames(60, 0.4);

    const narrationPromise = engine.renderAndPlayNarration("dedication:tele", makeSpec(1.0, 111));
    const choirPromise = engine.prepareChoir("carol:tele", {
      treble: makeSpec(2.0, 333),
      lead: makeSpec(2.0, 222),
      bass: makeSpec(2.0, 144),
    });

    await flushMicrotasks();
    for (const worker of workers) {
      worker.emitMessage({ type: "ready" });
    }
    await flushMicrotasks();

    const finishByF0 = (f0: number, durationSec: number, frames: TelemetryMessage[]) => {
      const worker = workers.find((w) =>
        w.posted.some((m) => m.type === "render" && m.source.f0 === f0),
      );
      expect(worker).toBeDefined();
      const msg = worker!.posted.find((m) => m.type === "render");
      expect(msg?.type).toBe("render");
      worker!.emitMessage({
        type: "done",
        jobId: msg!.type === "render" ? msg!.jobId : -1,
        pcm: new Float32Array(Math.floor(SYNTH_SAMPLE_RATE * durationSec)),
        sampleRate: SYNTH_SAMPLE_RATE,
        durationSec,
        telemetryHz: 30,
        frames,
      });
    };

    finishByF0(111, 1.0, narrationFrames);
    finishByF0(333, 2.0, trebleFrames);
    finishByF0(222, 2.0, leadFrames);
    finishByF0(144, 2.0, bassFrames);

    const narration = await narrationPromise;
    await choirPromise;
    expect(narration).toEqual({ durationSec: 1.0, startAt: 0.04, endAt: 1.04 });

    // Schedule prepared choir after a 1.0s count-in without stopping narration.
    const scheduled = engine.playPreparedChoir("carol:tele", {
      resolveStartAt: () => 2.04,
    });
    expect(scheduled).toEqual({ durationSec: 2.0, startAt: 2.04 });
    expect(engine.isNarrating()).toBe(true);

    // During narration window [0.04, 1.04): only lead receives narration frames.
    ctx.currentTime = 0.29; // elapsed = 0.25s -> index 7 at 30 Hz
    expect(engine.telemetryFor("lead")).toBe(narrationFrames[7]);
    expect(engine.telemetryFor("treble")).toBeNull();
    expect(engine.telemetryFor("bass")).toBeNull();

    // During count-in [1.04, 2.04): all mouths stay closed.
    ctx.currentTime = 1.54;
    expect(engine.telemetryFor("lead")).toBeNull();
    expect(engine.telemetryFor("treble")).toBeNull();
    expect(engine.telemetryFor("bass")).toBeNull();

    // Once choir startAt (2.04) arrives: all 3 parts report choir frames.
    ctx.currentTime = 2.29; // elapsed = 0.25s -> index 7 at 30 Hz
    expect(engine.telemetryFor("treble")).toBe(trebleFrames[7]);
    expect(engine.telemetryFor("lead")).toBe(leadFrames[7]);
    expect(engine.telemetryFor("bass")).toBe(bassFrames[7]);
  });

  it("stops both active narration and choir sources and terminates busy narrator and choir workers on stopAll()", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    // 1. Both narration and choir active simultaneously -> stopAll() stops all sources.
    const firstNarration = engine.renderAndPlayNarration("dedication:stop", makeSpec(2.0));
    const firstChoir = engine.prepareChoir("carol:stop", {
      treble: makeSpec(2.0),
      lead: makeSpec(2.0),
    });

    await flushMicrotasks();
    for (const worker of workers) {
      worker.emitMessage({ type: "ready" });
    }
    await flushMicrotasks();

    for (const worker of workers) {
      const msg = worker.posted.find((m) => m.type === "render");
      worker.emitMessage({
        type: "done",
        jobId: msg!.type === "render" ? msg!.jobId : -1,
        pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
        sampleRate: SYNTH_SAMPLE_RATE,
        durationSec: 2.0,
        telemetryHz: 30,
        frames: [],
      });
    }

    await firstNarration;
    await firstChoir;
    engine.playPreparedChoir("carol:stop", { resolveStartAt: () => 2.5 });
    expect(engine.isNarrating()).toBe(true);
    expect(engine.isPlaying()).toBe(true);

    const stopsBefore = ctx.bufferSourceStops;
    engine.stopAll();
    // 2 choir sources + 1 narration source = 3 stopped sources.
    expect(ctx.bufferSourceStops - stopsBefore).toBe(3);
    expect(engine.isNarrating()).toBe(false);
    expect(engine.narrationEndAt()).toBe(0);
    expect(engine.isPlaying()).toBe(false);

    // 2. Busy narrator + choir workers -> stopAll() terminates all busy workers.
    const busyNarration = engine.renderAndPlayNarration("dedication:busy", makeSpec(2.0));
    const busyChoir = engine.prepareChoir("carol:busy", {
      treble: makeSpec(2.0),
      lead: makeSpec(2.0),
    });
    await flushMicrotasks();

    engine.stopAll();
    expect(await busyNarration).toEqual({ durationSec: 0, startAt: 0, endAt: 0 });
    expect(await busyChoir).toEqual({ durationSec: 0 });
    for (const worker of workers) {
      expect(worker.terminated).toBe(true);
    }
  });

  it("returns true from tryAutoplayUnlock() when AudioContext is running and false without throwing when suspended", async () => {
    const runningCtx = new FakeAudioContext("running");
    const runningEngine = new ChoirAudioEngine({
      createWorker: () => new FakeWorker() as unknown as Worker,
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => runningCtx as unknown as AudioContext,
    });

    await expect(runningEngine.tryAutoplayUnlock()).resolves.toBe(true);
    expect(runningEngine.running).toBe(true);
    expect(runningEngine.graphReady).toBe(true);

    // Blocked autoplay where resume() resolves without transitioning to "running".
    const suspendedCtx = new FakeAudioContext("suspended");
    suspendedCtx.resume = () => {
      suspendedCtx.resumeCalls += 1;
      return Promise.resolve();
    };
    const suspendedEngine = new ChoirAudioEngine({
      createWorker: () => new FakeWorker() as unknown as Worker,
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => suspendedCtx as unknown as AudioContext,
    });

    await expect(suspendedEngine.tryAutoplayUnlock()).resolves.toBe(false);
    expect(suspendedEngine.running).toBe(false);

    // Strict browser where resume() hangs forever -> resolves false via 120ms timeout.
    vi.useFakeTimers();
    const hangingCtx = new FakeAudioContext("suspended");
    hangingCtx.resume = () => {
      hangingCtx.resumeCalls += 1;
      return new Promise<void>(() => undefined);
    };
    const hangingEngine = new ChoirAudioEngine({
      createWorker: () => new FakeWorker() as unknown as Worker,
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => hangingCtx as unknown as AudioContext,
    });

    const unlockPromise = hangingEngine.tryAutoplayUnlock();
    await vi.advanceTimersByTimeAsync(150);
    await expect(unlockPromise).resolves.toBe(false);
    expect(hangingEngine.running).toBe(false);
  });

  it("stops only narration source and narrator worker on stopNarration(), preserving active choir playback, choir workers, and choir lead telemetry", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const narrationFrames = makeTelemetryFrames(60, 0.1);
    const leadFrames = makeTelemetryFrames(60, 0.3);

    // 1. Both narration and choir active simultaneously.
    const narrationPromise = engine.renderAndPlayNarration("dedication:only", makeSpec(2.0, 111));
    const choirPromise = engine.prepareChoir("carol:only", {
      treble: makeSpec(2.0, 333),
      lead: makeSpec(2.0, 222),
    });

    await flushMicrotasks();
    for (const worker of workers) {
      worker.emitMessage({ type: "ready" });
    }
    await flushMicrotasks();

    const findWorkerByF0 = (f0: number) => {
      const worker = workers.find((w) =>
        w.posted.some((m) => m.type === "render" && m.source.f0 === f0),
      );
      expect(worker).toBeDefined();
      const msg = worker!.posted.find((m) => m.type === "render");
      expect(msg?.type).toBe("render");
      return { worker: worker!, jobId: msg!.type === "render" ? msg!.jobId : -1 };
    };

    const narrator1 = findWorkerByF0(111);
    const treble1 = findWorkerByF0(333);
    const lead1 = findWorkerByF0(222);

    narrator1.worker.emitMessage({
      type: "done",
      jobId: narrator1.jobId,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: narrationFrames,
    });
    treble1.worker.emitMessage({
      type: "done",
      jobId: treble1.jobId,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: [],
    });
    lead1.worker.emitMessage({
      type: "done",
      jobId: lead1.jobId,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: leadFrames,
    });

    await narrationPromise;
    await choirPromise;
    engine.playPreparedChoir("carol:only", { resolveStartAt: () => 0.04 });

    ctx.currentTime = 0.29; // elapsed = 0.25s -> frame index 7
    expect(engine.isNarrating()).toBe(true);
    expect(engine.isPlaying()).toBe(true);
    expect(engine.telemetryFor("lead")).toBe(narrationFrames[7]);

    const stopsBefore = ctx.bufferSourceStops;
    engine.stopNarration();

    // Only the 1 narration source was stopped; choir stays playing and takes over lead telemetry.
    expect(ctx.bufferSourceStops - stopsBefore).toBe(1);
    expect(engine.isNarrating()).toBe(false);
    expect(engine.narrationEndAt()).toBe(0);
    expect(engine.isPlaying()).toBe(true);
    expect(engine.telemetryFor("lead")).toBe(leadFrames[7]);

    // 2. Both narrator and choir workers busy synthesizing -> stopNarration() terminates only narrator.
    const busyNarration = engine.renderAndPlayNarration("dedication:synth-only", makeSpec(2.0, 115));
    const busyChoir = engine.prepareChoir("carol:synth-only", {
      treble: makeSpec(2.0, 335),
      lead: makeSpec(2.0, 225),
    });

    await flushMicrotasks();
    const findPendingByF0 = (f0: number) => {
      const worker = workers.find((w) =>
        w.posted.some((m) => m.type === "render" && m.source.f0 === f0),
      );
      expect(worker).toBeDefined();
      const msg = worker!.posted.find((m) => m.type === "render" && m.source.f0 === f0);
      expect(msg?.type).toBe("render");
      return { worker: worker!, jobId: msg!.type === "render" ? msg!.jobId : -1 };
    };

    const narrator2 = findPendingByF0(115);
    const treble2 = findPendingByF0(335);
    const lead2 = findPendingByF0(225);

    engine.stopNarration();

    expect(await busyNarration).toEqual({ durationSec: 0, startAt: 0, endAt: 0 });
    expect(narrator2.worker.terminated).toBe(true);
    expect(treble2.worker.terminated).toBe(false);
    expect(lead2.worker.terminated).toBe(false);

    // Choir workers remain intact and finish preparing their carol.
    treble2.worker.emitMessage({
      type: "done",
      jobId: treble2.jobId,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: [],
    });
    lead2.worker.emitMessage({
      type: "done",
      jobId: lead2.jobId,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: leadFrames,
    });
    expect(await busyChoir).toEqual({ durationSec: 2.0 });
  });

  it("stops active narration and cancels any busy narrator worker when renderAndPlayChoir() is called", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    // 1. Active narration -> renderAndPlayChoir() stops narration immediately.
    const activeNarration = engine.renderAndPlayNarration("dedication:overlap", makeSpec(2.0, 111));
    await flushMicrotasks();
    workers[0].emitMessage({ type: "ready" });
    await flushMicrotasks();
    const narrMsg1 = workers[0].posted.find((m) => m.type === "render");
    expect(narrMsg1?.type).toBe("render");
    workers[0].emitMessage({
      type: "done",
      jobId: narrMsg1!.type === "render" ? narrMsg1!.jobId : -1,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: makeTelemetryFrames(60, 0.1),
    });
    await activeNarration;
    expect(engine.isNarrating()).toBe(true);

    const stopsBefore = ctx.bufferSourceStops;
    const choirFromActive = engine.renderAndPlayChoir("decree:1", {
      lead: makeSpec(1.5, 222),
    });
    expect(ctx.bufferSourceStops - stopsBefore).toBe(1);
    expect(engine.isNarrating()).toBe(false);

    await flushMicrotasks();
    const leadWorker1 = workers[1];
    leadWorker1.emitMessage({ type: "ready" });
    await flushMicrotasks();
    const leadMsg1 = leadWorker1.posted.find((m) => m.type === "render");
    expect(leadMsg1?.type).toBe("render");
    leadWorker1.emitMessage({
      type: "done",
      jobId: leadMsg1!.type === "render" ? leadMsg1!.jobId : -1,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 1.5),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.5,
      telemetryHz: 30,
      frames: [],
    });
    await expect(choirFromActive).resolves.toEqual({ durationSec: 1.5, startAt: 0.04 });
    expect(engine.isNarrating()).toBe(false);

    // 2. Busy narrator worker synthesizing -> renderAndPlayChoir() terminates it and leaves isNarrating() === false.
    const busyNarration = engine.renderAndPlayNarration("dedication:busy-overlap", makeSpec(2.0, 112));
    await flushMicrotasks();
    const narrWorker = workers[0];
    const narrMsg2 = narrWorker.posted.filter((m) => m.type === "render")[1];
    expect(narrMsg2?.type).toBe("render");

    const choirFromBusy = engine.renderAndPlayChoir("decree:2", {
      lead: makeSpec(1.5, 222),
    });

    expect(await busyNarration).toEqual({ durationSec: 0, startAt: 0, endAt: 0 });
    expect(narrWorker.terminated).toBe(true);
    expect(engine.isNarrating()).toBe(false);

    await flushMicrotasks();
    const leadMsg2 = leadWorker1.posted.filter((m) => m.type === "render")[1];
    expect(leadMsg2?.type).toBe("render");
    leadWorker1.emitMessage({
      type: "done",
      jobId: leadMsg2!.type === "render" ? leadMsg2!.jobId : -1,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 1.5),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 1.5,
      telemetryHz: 30,
      frames: [],
    });
    await expect(choirFromBusy).resolves.toEqual({ durationSec: 1.5, startAt: 0.04 });
    expect(engine.isNarrating()).toBe(false);
  });
});

describe("ChoirAudioEngine error cleanup", () => {
  it("terminates busy sibling choir workers and rejects when one choir worker emits an error during prepareChoir or renderAndPlayChoir", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    // Start a concurrent narration so we verify choir errors leave narrator alive.
    const narrationPromise = engine.renderAndPlayNarration("dedication:err", makeSpec(2.0, 111));
    await flushMicrotasks();
    expect(workers).toHaveLength(1);
    const narratorWorker = workers[0];
    narratorWorker.emitMessage({ type: "ready" });
    await flushMicrotasks();

    // 1. prepareChoir(): treble errors while lead & bass are busy.
    const prepPromise = engine.prepareChoir("carol:err-prep", {
      treble: makeSpec(2.0, 333),
      lead: makeSpec(2.0, 222),
      bass: makeSpec(2.0, 144),
    });
    await flushMicrotasks();
    expect(workers).toHaveLength(4);
    for (const w of workers.slice(1)) {
      w.emitMessage({ type: "ready" });
    }
    await flushMicrotasks();

    const trebleWorker = workers[1];
    const leadWorker = workers[2];
    const bassWorker = workers[3];
    const trebleMsg = trebleWorker.posted.find((m) => m.type === "render");
    expect(trebleMsg?.type).toBe("render");
    trebleWorker.emitMessage({
      type: "error",
      jobId: trebleMsg!.type === "render" ? trebleMsg!.jobId : -1,
      message: "treble synth exploded",
    });

    await expect(prepPromise).rejects.toThrow("treble synth exploded");
    expect(leadWorker.terminated).toBe(true);
    expect(bassWorker.terminated).toBe(true);
    expect(narratorWorker.terminated).toBe(false);

    // 2. renderAndPlayChoir(): lead errors while treble is busy (new worker spawned for terminated lead slot).
    const playPromise = engine.renderAndPlayChoir("carol:err-play", {
      treble: makeSpec(2.0, 333),
      lead: makeSpec(2.0, 222),
    });
    await flushMicrotasks();
    expect(workers).toHaveLength(5);
    const newLeadWorker = workers[4];
    newLeadWorker.emitMessage({ type: "ready" });
    await flushMicrotasks();

    const leadMsg = newLeadWorker.posted.find((m) => m.type === "render");
    expect(leadMsg?.type).toBe("render");
    newLeadWorker.emitMessage({
      type: "error",
      jobId: leadMsg!.type === "render" ? leadMsg!.jobId : -1,
      message: "lead synth exploded",
    });

    await expect(playPromise).rejects.toThrow("lead synth exploded");
    expect(trebleWorker.terminated).toBe(true);

    // Finish narration cleanly so no dangling promise remains.
    const narrMsg = narratorWorker.posted.find((m) => m.type === "render");
    narratorWorker.emitMessage({
      type: "done",
      jobId: narrMsg!.type === "render" ? narrMsg!.jobId : -1,
      pcm: new Float32Array(SYNTH_SAMPLE_RATE * 2),
      sampleRate: SYNTH_SAMPLE_RATE,
      durationSec: 2.0,
      telemetryHz: 30,
      frames: [],
    });
    await narrationPromise;
  });

  it("terminates busy sibling choir workers when a worker fails during init (slot.ready rejects)", async () => {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    const prepPromise = engine.prepareChoir("carol:init-err", {
      treble: makeSpec(2.0, 333),
      lead: makeSpec(2.0, 222),
    });
    await flushMicrotasks();
    expect(workers).toHaveLength(2);

    // treble becomes ready and enters busy render state; lead fails during init.
    workers[0].emitMessage({ type: "ready" });
    await flushMicrotasks();
    expect(workers[0].posted.some((m) => m.type === "render")).toBe(true);

    workers[1].emitMessage({ type: "error", message: "wasm init failed" });

    await expect(prepPromise).rejects.toThrow("wasm init failed");
    expect(workers[0].terminated).toBe(true);
  });
});

describe("ChoirAudioEngine streaming playback", () => {
  const SR = SYNTH_SAMPLE_RATE;
  /** what the worker makes for a plan this long */
  const samplesFor = (durationSec: number) => Math.ceil((durationSec + 0.25) * SR);
  const tone = (length: number) => Float32Array.from({ length }, (_, i) => Math.sin(i * 0.013));

  async function streamingEngine() {
    const workers: FakeWorker[] = [];
    const ctx = new FakeAudioContext("running");
    const clock = { ms: 0 };
    const engine = new ChoirAudioEngine({
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w as unknown as Worker;
      },
      getWasmModule: () => FAKE_MODULE,
      unlockIos: () => undefined,
      createAudioContext: () => ctx as unknown as AudioContext,
      now: () => clock.ms,
    });
    return { workers, ctx, clock, engine };
  }

  /** Answers the worker's ready, and returns a way to send its job's audio. */
  async function job(worker: FakeWorker, pcm: Float32Array) {
    worker.emitMessage({ type: "ready" });
    await flushMicrotasks();
    const msg = worker.posted.find((m) => m.type === "render");
    if (msg?.type !== "render") throw new Error("no render posted");
    let sent = 0;
    return {
      chunk(toSec: number) {
        const to = Math.min(pcm.length, Math.round(toSec * SR));
        worker.emitMessage({
          type: "chunk",
          jobId: msg.jobId,
          pcm: pcm.slice(sent, to),
          frames: makeTelemetryFrames(Math.round(((to - sent) / SR) * 30), sent / SR),
          telemetryHz: 30,
          totalSamples: pcm.length,
        });
        sent = to;
      },
      done() {
        worker.emitMessage({
          type: "done",
          jobId: msg.jobId,
          pcm: pcm.slice(sent),
          sampleRate: SR,
          durationSec: msg.durationSec,
          telemetryHz: 30,
          frames: [],
        });
        sent = pcm.length;
      },
    };
  }

  /** Mixes what the context was asked to play, from `startAt`, back into one track. */
  function mixdown(ctx: FakeAudioContext, startAt: number, length: number): Float32Array {
    const out = new Float32Array(length);
    for (const { when, offset, data } of ctx.started.filter((s) => s.when >= startAt)) {
      const at = Math.round((when - startAt + offset) * SR);
      const skip = Math.round(offset * SR);
      for (let i = skip; i < data.length && at - skip + i < length; i += 1) out[at - skip + i] += data[i];
    }
    return out;
  }

  it("starts the choir once rendering is safely ahead, and plays every sample once as the rest arrives", async () => {
    const { workers, ctx, clock, engine } = await streamingEngine();
    const pcm = tone(samplesFor(10));
    let prepared = false;
    const prep = engine.prepareChoir("carol:stream", { lead: makeSpec(10, 222) }).then((r) => {
      prepared = true;
      return r;
    });
    await flushMicrotasks();
    const lead = await job(workers[0], pcm);

    clock.ms = 200;
    lead.chunk(1);
    await flushMicrotasks();
    expect(prepared).toBe(false);

    clock.ms = 400;
    lead.chunk(2);
    expect(await prep).toEqual({ durationSec: 10 });

    const startAt = 1;
    const play = engine.playPreparedChoir("carol:stream", { resolveStartAt: () => startAt });
    expect(play).toEqual({ durationSec: 10, startAt });
    const scheduledAtStart = ctx.started.length;

    for (let sec = 2.5; sec < 10.25; sec += 0.5) lead.chunk(sec);
    lead.done();
    expect(ctx.started.length).toBeGreaterThan(scheduledAtStart + 5);

    const heard = mixdown(ctx, startAt, pcm.length);
    let worst = 0;
    for (let i = 0; i < pcm.length; i += 1) worst = Math.max(worst, Math.abs(heard[i] - pcm[i]));
    expect(worst).toBeLessThan(1e-6);

    ctx.currentTime = startAt + 4;
    expect(engine.isPlaying()).toBe(true);
    expect(engine.telemetryFor("lead")?.beatStep).toBe(0);
  });

  it("waits longer when rendering is slower than playback", async () => {
    const { workers, clock, engine } = await streamingEngine();
    let prepared = false;
    const prep = engine.prepareChoir("carol:slow", { lead: makeSpec(10, 222) }).then((r) => {
      prepared = true;
      return r;
    });
    await flushMicrotasks();
    const lead = await job(workers[0], tone(samplesFor(10)));

    // Half real time: the last 4 seconds of the song would arrive too late.
    for (let sec = 1; sec <= 6; sec += 1) {
      clock.ms = sec * 2000;
      lead.chunk(sec);
    }
    await flushMicrotasks();
    expect(prepared).toBe(false);

    clock.ms = 14000;
    lead.chunk(7);
    expect(await prep).toEqual({ durationSec: 10 });
  });

  it("starts the dedication before its render finishes", async () => {
    const { workers, ctx, clock, engine } = await streamingEngine();
    const pcm = tone(samplesFor(6));
    const narration = engine.renderAndPlayNarration("dedication:stream", makeSpec(6, 111));
    await flushMicrotasks();
    const narrator = await job(workers[0], pcm);

    clock.ms = 300;
    narrator.chunk(2);
    expect(await narration).toEqual({
      durationSec: pcm.length / SR,
      startAt: 0.04,
      endAt: 0.04 + pcm.length / SR,
    });
    expect(engine.isNarrating()).toBe(true);

    narrator.chunk(4);
    narrator.done();
    const heard = mixdown(ctx, 0.04, pcm.length);
    expect(Math.max(...pcm.map((v, i) => Math.abs(heard[i] - v)))).toBeLessThan(1e-6);
  });

  it("starts a stretch that arrives late at once, part way in", async () => {
    const { workers, ctx, clock, engine } = await streamingEngine();
    const prep = engine.prepareChoir("carol:late", { lead: makeSpec(10, 222) });
    await flushMicrotasks();
    const lead = await job(workers[0], tone(samplesFor(10)));
    clock.ms = 400;
    lead.chunk(2);
    await prep;
    engine.playPreparedChoir("carol:late", { resolveStartAt: () => 1 });

    ctx.currentTime = 3.2;
    lead.chunk(3);
    const late = ctx.started.at(-1)!;
    expect(late.when).toBe(3.2);
    expect(late.offset).toBeGreaterThan(0.2);
  });
});
