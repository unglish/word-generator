import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MidiBackingEngine,
  buildCarolBackingEvents,
  buildCountInEvents,
  buildVampBarEvents,
  computeCountInEntry,
  computeNextDownbeat,
  midiToHz,
  type BackingCarolStep,
  type BackingFeel,
  type BackingVampSpec,
} from "./midiBacking.ts";

interface RecordedAudioParam {
  value: number;
  setValueCalls: Array<{ value: number; time: number }>;
  linearRampCalls: Array<{ value: number; time: number }>;
  expRampCalls: Array<{ value: number; time: number }>;
  targetCalls: Array<{ value: number; time: number; tc: number }>;
  cancelCalls: number[];
  setValueAtTime: (value: number, time: number) => void;
  linearRampToValueAtTime: (value: number, time: number) => void;
  exponentialRampToValueAtTime: (value: number, time: number) => void;
  setTargetAtTime: (value: number, time: number, tc: number) => void;
  cancelScheduledValues: (time: number) => void;
}

function makeParam(initial = 1): RecordedAudioParam {
  const param: RecordedAudioParam = {
    value: initial,
    setValueCalls: [],
    linearRampCalls: [],
    expRampCalls: [],
    targetCalls: [],
    cancelCalls: [],
    setValueAtTime(value: number, time: number) {
      param.value = value;
      param.setValueCalls.push({ value, time });
    },
    linearRampToValueAtTime(value: number, time: number) {
      param.value = value;
      param.linearRampCalls.push({ value, time });
    },
    exponentialRampToValueAtTime(value: number, time: number) {
      param.value = value;
      param.expRampCalls.push({ value, time });
    },
    setTargetAtTime(value: number, time: number, tc: number) {
      param.value = value;
      param.targetCalls.push({ value, time, tc });
    },
    cancelScheduledValues(time: number) {
      param.cancelCalls.push(time);
    },
  };
  return param;
}

interface RecordedOscillator {
  type: OscillatorType;
  frequency: RecordedAudioParam;
  starts: number[];
  stops: number[];
  connectedTo: unknown[];
  disconnected: boolean;
  onended: (() => void) | null;
}

interface RecordedBufferSource {
  buffer: AudioBuffer | null;
  starts: number[];
  stops: number[];
  onended: (() => void) | null;
}

interface RecordedGain {
  gain: RecordedAudioParam;
  connectedTo: unknown[];
  disconnected: boolean;
  node: GainNode;
}

interface RecordedFilter {
  type: BiquadFilterType;
  frequency: RecordedAudioParam;
  Q: RecordedAudioParam;
  node: BiquadFilterNode;
}

class MockBackingAudioContext {
  currentTime = 0;
  sampleRate = 48000;
  readonly destination = {} as AudioDestinationNode;
  readonly gains: RecordedGain[] = [];
  readonly oscillators: RecordedOscillator[] = [];
  readonly bufferSources: RecordedBufferSource[] = [];
  readonly filters: RecordedFilter[] = [];

  createGain(): GainNode {
    const gain = makeParam(1);
    const connectedTo: unknown[] = [];
    const rec: RecordedGain = {
      gain,
      connectedTo,
      disconnected: false,
      node: null as unknown as GainNode,
    };
    const node = {
      gain,
      connect: (target: unknown) => {
        connectedTo.push(target);
        return target;
      },
      disconnect: () => {
        rec.disconnected = true;
      },
    } as unknown as GainNode;
    rec.node = node;
    this.gains.push(rec);
    return node;
  }

  createBiquadFilter(): BiquadFilterNode {
    const rec: RecordedFilter = {
      type: "lowpass" as BiquadFilterType,
      frequency: makeParam(1000),
      Q: makeParam(1),
      node: null as unknown as BiquadFilterNode,
    };
    const node = {
      get type() {
        return rec.type;
      },
      set type(val: BiquadFilterType) {
        rec.type = val;
      },
      frequency: rec.frequency,
      Q: rec.Q,
      connect: () => undefined,
      disconnect: () => undefined,
    } as unknown as BiquadFilterNode;
    rec.node = node;
    this.filters.push(rec);
    return node;
  }

  createOscillator(): OscillatorNode {
    const rec: RecordedOscillator = {
      type: "sine",
      frequency: makeParam(440),
      starts: [],
      stops: [],
      connectedTo: [],
      disconnected: false,
      onended: null,
    };
    this.oscillators.push(rec);
    const node = {
      get type() {
        return rec.type;
      },
      set type(val: OscillatorType) {
        rec.type = val;
      },
      frequency: rec.frequency,
      get onended() {
        return rec.onended;
      },
      set onended(fn: (() => void) | null) {
        rec.onended = fn;
      },
      connect: (target: unknown) => {
        rec.connectedTo.push(target);
        return target;
      },
      disconnect: () => {
        rec.disconnected = true;
      },
      start: (when = 0) => {
        rec.starts.push(when);
      },
      stop: (when = 0) => {
        rec.stops.push(when);
      },
    };
    return node as unknown as OscillatorNode;
  }

  createBuffer(_channels: number, length: number, sampleRate: number): AudioBuffer {
    const data = new Float32Array(length);
    return {
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: () => data,
    } as unknown as AudioBuffer;
  }

  createBufferSource(): AudioBufferSourceNode {
    const rec: RecordedBufferSource = {
      buffer: null,
      starts: [],
      stops: [],
      onended: null,
    };
    this.bufferSources.push(rec);
    const node = {
      get buffer() {
        return rec.buffer;
      },
      set buffer(val: AudioBuffer | null) {
        rec.buffer = val;
      },
      get onended() {
        return rec.onended;
      },
      set onended(fn: (() => void) | null) {
        rec.onended = fn;
      },
      connect: () => undefined,
      disconnect: () => undefined,
      start: (when = 0) => {
        rec.starts.push(when);
      },
      stop: (when = 0) => {
        rec.stops.push(when);
      },
    };
    return node as unknown as AudioBufferSourceNode;
  }
}

afterEach(() => {
  vi.useRealTimers();
});

describe("midiToHz", () => {
  it("converts standard MIDI note numbers accurately", () => {
    expect(midiToHz(69)).toBeCloseTo(440, 6);
    expect(midiToHz(57)).toBeCloseTo(220, 6);
    expect(midiToHz(60)).toBeCloseTo(261.625565, 4);
  });
});

describe("computeNextDownbeat", () => {
  it("aligns strictly to vampStartSec + k * barSec with >= nowSec + minLeadSec in 4/4", () => {
    const vampStart = 0.5;
    const bpm = 120; // beat = 0.5s, 4/4 bar = 2.0s
    const barSec = 2.0;

    // Mid-bar 0: next downbeat is bar 1 (2.5s)
    const d1 = computeNextDownbeat(1.1, vampStart, bpm, 4, 0.08);
    expect(d1).toBeCloseTo(vampStart + 1 * barSec, 9);
    expect(d1).toBeGreaterThanOrEqual(1.1 + 0.08);

    // Too close to bar 1 (2.45 + 0.08 = 2.53 > 2.5): skips to bar 2 (4.5s)
    const d2 = computeNextDownbeat(2.45, vampStart, bpm, 4, 0.08);
    expect(d2).toBeCloseTo(vampStart + 2 * barSec, 9);
    expect(d2).toBeGreaterThanOrEqual(2.45 + 0.08);

    // Before vampStartSec: lands on bar 0 (0.5s)
    const d0 = computeNextDownbeat(0.1, vampStart, bpm, 4, 0.08);
    expect(d0).toBeCloseTo(vampStart, 9);
    expect(d0).toBeGreaterThanOrEqual(0.1 + 0.08);
  });

  it("aligns strictly to vampStartSec + k * barSec in 3/4 time", () => {
    const vampStart = 0.25;
    const bpm = 90; // beat = 2/3s, 3/4 bar = 2.0s
    const barSec = (60 / bpm) * 3;

    const samples = [0.25, 0.9, 2.15, 2.2, 4.19, 6.0];
    for (const now of samples) {
      const next = computeNextDownbeat(now, vampStart, bpm, 3, 0.08);
      expect(next).toBeGreaterThanOrEqual(now + 0.08 - 1e-12);
      const barsFromStart = (next - vampStart) / barSec;
      expect(Math.round(barsFromStart)).toBeGreaterThanOrEqual(0);
      expect(Math.abs(barsFromStart - Math.round(barsFromStart))).toBeLessThan(1e-9);
    }
  });
});

describe("buildVampBarEvents", () => {
  const feels: readonly BackingFeel[] = ["oompah", "waltz", "sleigh", "carillon", "hymn"];

  it("emits non-empty organ, bass, celesta, and sleigh events inside [0, barDurationSec) for every feel", () => {
    for (const feel of feels) {
      const beatsPerBar: 3 | 4 = feel === "waltz" || feel === "carillon" ? 3 : 4;
      const spec: BackingVampSpec = {
        bpm: 120,
        beatsPerBar,
        vampChords: [
          [60, 64, 67],
          [65, 69, 72],
          [67, 71, 74],
        ],
        feel,
      };
      const barSec = (60 / spec.bpm) * spec.beatsPerBar;
      const events = buildVampBarEvents(1, spec);

      expect(events.length).toBeGreaterThan(0);
      expect(events.some((e) => e.instrument === "organ")).toBe(true);
      expect(events.some((e) => e.instrument === "bass")).toBe(true);
      expect(events.some((e) => e.instrument === "celesta")).toBe(true);
      expect(events.some((e) => e.instrument === "sleigh")).toBe(true);

      for (const ev of events) {
        expect(Number.isFinite(ev.timeSec)).toBe(true);
        expect(Number.isFinite(ev.durationSec)).toBe(true);
        expect(Number.isFinite(ev.midi)).toBe(true);
        expect(Number.isFinite(ev.velocity)).toBe(true);
        expect(ev.timeSec).toBeGreaterThanOrEqual(0);
        expect(ev.timeSec).toBeLessThan(barSec);
        expect(ev.durationSec).toBeGreaterThan(0);
        expect(ev.velocity).toBeGreaterThan(0);
        expect(ev.velocity).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("buildCarolBackingEvents", () => {
  const sampleSteps: readonly BackingCarolStep[] = [
    // Phrase 1 (F major)
    { startSec: 0.0, durationSec: 0.75, leadMidi: 72, upperMidi: 77, bassMidi: 65 },
    { startSec: 0.75, durationSec: 0.25, leadMidi: 70, upperMidi: 74, bassMidi: 67 },
    { startSec: 1.0, durationSec: 0.5, leadMidi: 69, upperMidi: 72, bassMidi: 65 },
    { startSec: 1.5, durationSec: 0.5, leadMidi: 67, upperMidi: 70, bassMidi: 60 },
    // Phrase 2 (Refrain)
    { startSec: 2.0, durationSec: 0.5, leadMidi: 65, upperMidi: 69, bassMidi: 65, refrain: true },
    { startSec: 2.5, durationSec: 0.5, leadMidi: 67, upperMidi: 70, bassMidi: 60, refrain: true },
    { startSec: 3.0, durationSec: 0.5, leadMidi: 69, upperMidi: 72, bassMidi: 65, refrain: true },
    { startSec: 3.5, durationSec: 1.0, leadMidi: 65, upperMidi: 69, bassMidi: 65, refrain: true },
  ];

  it("emits consonant, finite-time accompaniment across a multi-phrase carol without negative times or NaNs", () => {
    const events = buildCarolBackingEvents(sampleSteps, 120, 4, "oompah");

    expect(events.length).toBeGreaterThan(10);
    expect(events.some((e) => e.instrument === "organ")).toBe(true);
    expect(events.some((e) => e.instrument === "bass")).toBe(true);
    expect(events.some((e) => e.instrument === "celesta")).toBe(true);
    expect(events.some((e) => e.instrument === "sleigh")).toBe(true);

    let prevTime = -Infinity;
    for (const ev of events) {
      expect(Number.isFinite(ev.timeSec)).toBe(true);
      expect(Number.isFinite(ev.durationSec)).toBe(true);
      expect(Number.isFinite(ev.midi)).toBe(true);
      expect(Number.isFinite(ev.velocity)).toBe(true);
      expect(ev.timeSec).toBeGreaterThanOrEqual(0);
      expect(ev.timeSec).toBeGreaterThanOrEqual(prevTime);
      expect(ev.durationSec).toBeGreaterThan(0);
      expect(ev.velocity).toBeGreaterThan(0);
      expect(ev.velocity).toBeLessThanOrEqual(1);
      prevTime = ev.timeSec;
    }
  });

  it("returns an empty list when given no valid carol steps", () => {
    expect(buildCarolBackingEvents([], 120, 4, "sleigh")).toEqual([]);
  });

  it("keeps steady on-the-beat backing events and holds resolving harmony across phrase rests and final tail", () => {
    // 120 BPM (0.5s/beat), 4/4 (2.0s/bar).
    // Phrase 1 sings beats 0..3 (0.0s..1.5s), then rests for 1 full beat (1.5s..2.0s).
    // Phrase 2 sings beats 4..7 (2.0s..3.5s), then rests for 1 final beat (3.5s..4.0s = totalDurationSec).
    const restedSteps: readonly BackingCarolStep[] = [
      { startSec: 0.0, durationSec: 0.5, leadMidi: 72, upperMidi: 77, bassMidi: 65 },
      { startSec: 0.5, durationSec: 0.5, leadMidi: 70, upperMidi: 74, bassMidi: 60 },
      { startSec: 1.0, durationSec: 0.5, leadMidi: 69, upperMidi: 72, bassMidi: 65 },
      { startSec: 2.0, durationSec: 0.5, leadMidi: 67, upperMidi: 70, bassMidi: 60 },
      { startSec: 2.5, durationSec: 0.5, leadMidi: 69, upperMidi: 72, bassMidi: 65 },
      { startSec: 3.0, durationSec: 0.5, leadMidi: 65, upperMidi: 69, bassMidi: 65 },
    ];

    const events = buildCarolBackingEvents(restedSteps, 120, 4, "sleigh", 4.0);

    // Beat 3 (1.5s) falls inside the inter-phrase rest, and beat 7 (3.5s) falls inside the final rest tail.
    const bassAtRest = events.filter(
      (ev) => ev.instrument === "bass" && Math.abs(ev.timeSec - 1.5) < 1e-6,
    );
    const sleighAtRest = events.filter(
      (ev) => ev.instrument === "sleigh" && Math.abs(ev.timeSec - 1.5) < 1e-6,
    );
    const bassAtTail = events.filter(
      (ev) => ev.instrument === "bass" && Math.abs(ev.timeSec - 3.5) < 1e-6,
    );
    const sleighAtTail = events.filter(
      (ev) => ev.instrument === "sleigh" && Math.abs(ev.timeSec - 3.5) < 1e-6,
    );

    expect(bassAtRest.length).toBeGreaterThan(0);
    expect(sleighAtRest.length).toBeGreaterThan(0);
    expect(bassAtTail.length).toBeGreaterThan(0);
    expect(sleighAtTail.length).toBeGreaterThan(0);

    // Resolving organ chords from step at 1.0s and final step at 3.0s sustain across their rest windows.
    const organBeforeRest = events.filter(
      (ev) => ev.instrument === "organ" && Math.abs(ev.timeSec - 1.0) < 1e-6,
    );
    const organBeforeTail = events.filter(
      (ev) => ev.instrument === "organ" && Math.abs(ev.timeSec - 3.0) < 1e-6,
    );
    expect(organBeforeRest.length).toBeGreaterThan(0);
    expect(organBeforeRest[0].timeSec + organBeforeRest[0].durationSec).toBeGreaterThan(1.75);
    expect(organBeforeTail.length).toBeGreaterThan(0);
    expect(organBeforeTail[0].timeSec + organBeforeTail[0].durationSec).toBeGreaterThan(3.75);
  });

  it("puts the downbeat accents on the carol's own bar lines when a bar has three beats", () => {
    // 120 BPM (0.5 s a beat): a 4-beat bar, a 3-beat bar, then a 4-beat bar.
    const steps: readonly BackingCarolStep[] = Array.from({ length: 11 }, (_, i) => ({
      startSec: i * 0.5,
      durationSec: 0.5,
      leadMidi: 72,
      upperMidi: 76,
      bassMidi: 60,
    }));
    const bars = [
      { startSec: 0, beats: 4 },
      { startSec: 2, beats: 3 },
      { startSec: 3.5, beats: 4 },
    ];
    const events = buildCarolBackingEvents(steps, 120, 4, "oompah", 5.5, bars);
    const accents = events
      .filter((ev) => ev.instrument === "celesta" && ev.velocity === 0.5)
      .map((ev) => ev.timeSec);
    expect(accents).toEqual([0, 2, 3.5]);
    // The oompah bass answers on beat 3 of a 4-beat bar and on the last beat of a 3-beat bar.
    const bassTimes = events.filter((ev) => ev.instrument === "bass").map((ev) => ev.timeSec);
    expect(bassTimes).toEqual([0, 1, 2, 3, 3.5, 4.5]);
  });
});

describe("MidiBackingEngine", () => {
  it("schedules vamp bars, transitions cleanly to carol at exact startAt, and halts lookahead on stop()", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    const spec: BackingVampSpec = {
      bpm: 120, // 0.5s beat, 2.0s bar
      beatsPerBar: 4,
      vampChords: [
        [65, 69, 72],
        [60, 64, 67],
      ],
      feel: "oompah",
    };

    const vampStart = engine.startVamp(ctx, ctx.destination, spec);
    expect(vampStart).toBeCloseTo(0.02, 6);
    expect(mockCtx.oscillators.length).toBeGreaterThan(0);
    expect(mockCtx.bufferSources.length).toBeGreaterThan(0);

    // Beat phase advances smoothly with ctx.currentTime
    mockCtx.currentTime = 1.02; // 1.0s after vampStart = 2 beats at 120 BPM
    expect(engine.beatPhase(ctx)).toBeCloseTo(2.0, 6);

    // Next downbeat from t = 1.02 should be bar 1 = 0.02 + 2.0 = 2.02
    const startAt = engine.nextDownbeatTime(ctx);
    expect(startAt).toBeCloseTo(2.02, 6);

    // Smooth mute/unmute toggle does not throw and targets busGain
    engine.setEnabled(false);
    expect(mockCtx.gains[0].gain.targetCalls.at(-1)?.value).toBe(0);
    engine.setEnabled(true);
    expect(mockCtx.gains[0].gain.targetCalls.at(-1)?.value).toBe(1);

    // Build a 12-second carol so lookahead schedules incrementally rather than all at once
    const steps: BackingCarolStep[] = Array.from({ length: 24 }, (_, idx) => ({
      startSec: idx * 0.5,
      durationSec: 0.5,
      leadMidi: 72,
      upperMidi: 77,
      bassMidi: 65,
      refrain: idx >= 16,
    }));

    const oscBeforeTransition = mockCtx.oscillators.length;
    engine.transitionToCarol(ctx, ctx.destination, steps, startAt, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "oompah",
    });

    // At t = 1.02, startAt (2.02) is beyond 0.25s lookahead, so carol events haven't flooded AudioNodes yet
    expect(mockCtx.oscillators.length).toBe(oscBeforeTransition);
    expect(engine.beatPhase(ctx)).toBeCloseTo(-2.0, 6);

    // Advance close to startAt (1.90s -> within 0.25s lookahead of 2.02s)
    mockCtx.currentTime = 1.9;
    vi.advanceTimersByTime(50);

    const carolOscs = mockCtx.oscillators.slice(oscBeforeTransition);
    expect(carolOscs.length).toBeGreaterThan(0);
    expect(Math.min(...carolOscs.map((o) => o.starts[0]))).toBeCloseTo(startAt, 6);
    // Lookahead keeps node count bounded: events at startAt + 10s must not be scheduled yet
    expect(Math.max(...carolOscs.map((o) => o.starts[0]))).toBeLessThan(startAt + 1.0);

    // Advance to startAt and verify beatPhase is 0
    mockCtx.currentTime = startAt;
    expect(engine.beatPhase(ctx)).toBeCloseTo(0, 6);

    // Stop halts lookahead cleanly — advancing time and timers creates zero new nodes
    engine.stop();
    const oscAfterStop = mockCtx.oscillators.length;
    const srcAfterStop = mockCtx.bufferSources.length;

    mockCtx.currentTime = startAt + 3.0;
    vi.advanceTimersByTime(300);

    expect(mockCtx.oscillators.length).toBe(oscAfterStop);
    expect(mockCtx.bufferSources.length).toBe(srcAfterStop);
    expect(engine.beatPhase(ctx)).toBe(0);
  });

  it("returns ctx.currentTime + default 0.06 when nextDownbeatTime is called with no active vamp", () => {
    const mockCtx = new MockBackingAudioContext();
    mockCtx.currentTime = 3.5;
    const engine = new MidiBackingEngine();
    expect(engine.nextDownbeatTime(mockCtx as unknown as AudioContext)).toBeCloseTo(3.56, 6);
    expect(engine.nextDownbeatTime(mockCtx as unknown as AudioContext, 0.12)).toBeCloseTo(3.62, 6);
  });

  it("schedules vamp bars before countInStartAt, count-in events in [countInStartAt, startAt), and carol events at startAt+", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    const spec: BackingVampSpec = {
      bpm: 120, // 0.5s beat, 2.0s bar
      beatsPerBar: 4,
      vampChords: [
        [65, 69, 72],
        [60, 64, 67],
      ],
      feel: "oompah",
    };

    const vampStart = engine.startVamp(ctx, ctx.destination, spec);
    expect(vampStart).toBeCloseTo(0.02, 6);

    // Finish synthesis early (mid-bar 0): minPreludeBars=2 forces full bars 0 and 1 before count-in at bar 2 (4.02s).
    mockCtx.currentTime = 0.5;
    const entry = engine.nextCountInEntry(ctx, { minLeadSec: 0.12, minPreludeBars: 2 });
    expect(entry.countInBeats).toBe(4);
    expect(entry.beatSec).toBeCloseTo(0.5, 9);
    expect(entry.countInStartAt).toBeCloseTo(4.02, 6);
    expect(entry.carolStartAt).toBeCloseTo(6.02, 6);

    const steps: BackingCarolStep[] = Array.from({ length: 8 }, (_, idx) => ({
      startSec: idx * 0.5,
      durationSec: 0.5,
      leadMidi: 72,
      upperMidi: 77,
      bassMidi: 65,
      refrain: idx >= 4,
    }));

    engine.transitionToCarol(ctx, ctx.destination, steps, entry.carolStartAt, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "oompah",
      totalDurationSec: 4.0,
      countInStartAt: entry.countInStartAt,
    });

    // Immediately after transitionToCarol at t=0.5s, vamp bar 1 (2.02..4.02) was filled strictly before countInStartAt.
    const vampOscStarts = mockCtx.oscillators.map((o) => o.starts[0]);
    const vampSleighStarts = mockCtx.bufferSources.map((s) => s.starts[0]);
    expect(Math.max(...vampOscStarts)).toBeLessThan(entry.countInStartAt);
    expect(Math.max(...vampSleighStarts)).toBeLessThan(entry.countInStartAt);
    expect(Math.max(...vampOscStarts)).toBeGreaterThanOrEqual(2.02);

    const oscAfterVamp = mockCtx.oscillators.length;
    const sleighAfterVamp = mockCtx.bufferSources.length;

    // Walk across the count-in window [4.02, 6.02) stopping before carol lookahead (5.77 + 0.25 = 6.02 -> stop at 5.65).
    for (const t of [3.85, 4.35, 4.85, 5.35, 5.65]) {
      mockCtx.currentTime = t;
      vi.advanceTimersByTime(50);
    }

    const countInOscs = mockCtx.oscillators.slice(oscAfterVamp);
    const countInSleighs = mockCtx.bufferSources.slice(sleighAfterVamp);
    expect(countInOscs.length).toBeGreaterThan(0);
    expect(countInSleighs.length).toBe(5); // 4 beats + 1 final half-beat upbeat shimmer

    const countInSleighTimes = countInSleighs.map((s) => s.starts[0]);
    expect(countInSleighTimes[0]).toBeCloseTo(4.02, 6);
    expect(countInSleighTimes[1]).toBeCloseTo(4.52, 6);
    expect(countInSleighTimes[2]).toBeCloseTo(5.02, 6);
    expect(countInSleighTimes[3]).toBeCloseTo(5.52, 6);
    expect(countInSleighTimes[4]).toBeCloseTo(5.77, 6);
    expect(Math.min(...countInOscs.map((o) => o.starts[0]))).toBeCloseTo(entry.countInStartAt, 6);
    expect(Math.max(...countInOscs.map((o) => o.starts[0]))).toBeLessThan(entry.carolStartAt);

    // beatPhase is smooth and negative across [countInStartAt, carolStartAt)
    mockCtx.currentTime = entry.countInStartAt;
    expect(engine.beatPhase(ctx)).toBeCloseTo(-4.0, 6);
    mockCtx.currentTime = entry.countInStartAt + 1.0;
    expect(engine.beatPhase(ctx)).toBeCloseTo(-2.0, 6);
    mockCtx.currentTime = entry.carolStartAt;
    expect(engine.beatPhase(ctx)).toBeCloseTo(0.0, 6);

    // Advance into carol lookahead and confirm carol events start strictly at carolStartAt+
    const oscBeforeCarol = mockCtx.oscillators.length;
    mockCtx.currentTime = 5.9;
    vi.advanceTimersByTime(50);

    const carolOscs = mockCtx.oscillators.slice(oscBeforeCarol);
    expect(carolOscs.length).toBeGreaterThan(0);
    expect(Math.min(...carolOscs.map((o) => o.starts[0]))).toBeCloseTo(entry.carolStartAt, 6);

    engine.stop();
  });

  it("computes a 1-bar count-in from now + minLeadSec when nextCountInEntry is called with no active vamp", () => {
    const mockCtx = new MockBackingAudioContext();
    mockCtx.currentTime = 2.0;
    const engine = new MidiBackingEngine();
    const entry = engine.nextCountInEntry(mockCtx as unknown as AudioContext, { minLeadSec: 0.1 });
    expect(entry.countInStartAt).toBeCloseTo(2.1, 6);
    expect(entry.countInBeats).toBe(4);
    expect(entry.carolStartAt).toBeCloseTo(2.1 + entry.beatSec * entry.countInBeats, 6);
  });

  it("ramps duckGain smoothly via setDuckLevel without interfering with setEnabled(false) mute", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    const spec: BackingVampSpec = {
      bpm: 120,
      beatsPerBar: 4,
      vampChords: [[60, 64, 67]],
      feel: "hymn",
    };

    engine.startVamp(ctx, ctx.destination, spec);
    // gains[0] is busGain (mute control), gains[1] is duckGain (in series ahead of busGain).
    const busGain = mockCtx.gains[0].gain;
    const duckGain = mockCtx.gains[1].gain;
    expect(busGain.value).toBe(1);
    expect(duckGain.value).toBe(1);

    // Duck smoothly for spoken narration.
    mockCtx.currentTime = 0.25;
    engine.setDuckLevel(0.36);
    expect(duckGain.cancelCalls.at(-1)).toBeCloseTo(0.25, 6);
    expect(duckGain.setValueCalls.at(-1)).toEqual({ value: 1, time: 0.25 });
    expect(duckGain.linearRampCalls.at(-1)).toEqual({ value: 0.36, time: 0.5 });

    // Schedule future swell back to full volume ahead of count-in; anchors at 0.36.
    engine.setDuckLevel(1.5, 3.85, 0.3); // clamped to 1
    expect(duckGain.cancelCalls.at(-1)).toBeCloseTo(3.85, 6);
    expect(duckGain.setValueCalls.at(-1)).toEqual({ value: 0.36, time: 3.85 });
    expect(duckGain.linearRampCalls.at(-1)).toEqual({ value: 1, time: 4.15 });

    // Clamps below minimum 0.1.
    engine.setDuckLevel(0.01, 4.5, 0.2);
    expect(duckGain.linearRampCalls.at(-1)).toEqual({ value: 0.1, time: 4.7 });

    // setEnabled(false) independently mutes busGain without disturbing duckGain.
    const duckRampsBeforeMute = duckGain.linearRampCalls.length;
    engine.setEnabled(false);
    expect(busGain.targetCalls.at(-1)?.value).toBe(0);
    expect(duckGain.linearRampCalls.length).toBe(duckRampsBeforeMute);

    engine.setEnabled(true);
    expect(busGain.targetCalls.at(-1)?.value).toBe(1);

    // stop() resets duckGain cleanly back to 1.
    engine.stop();
    expect(duckGain.value).toBe(1);
    expect(duckGain.setValueCalls.at(-1)?.value).toBe(1);
  });

  it("anchors smoothly at scheduled duck level when a future swell is cancelled mid-narration", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    engine.startVamp(ctx, ctx.destination, {
      bpm: 120,
      beatsPerBar: 4,
      vampChords: [[60, 64, 67]],
      feel: "hymn",
    });

    const duckGain = mockCtx.gains[1].gain;

    // Duck for narration at t = 0
    engine.setDuckLevel(0.36, 0, 0.2);

    // Schedule future swell ahead of count-in at t = 12.07
    mockCtx.currentTime = 1.0;
    engine.setDuckLevel(1, 12.07, 0.22);

    // Skip prelude mid-narration at t = 2.0 -> swell at 2.03
    mockCtx.currentTime = 2.0;
    engine.setDuckLevel(1, 2.03, 0.05);

    expect(duckGain.cancelCalls.at(-1)).toBeCloseTo(2.03, 6);
    expect(duckGain.setValueCalls.at(-1)).toEqual({ value: 0.36, time: 2.03 });
    expect(duckGain.linearRampCalls.at(-1)?.value).toBe(1);
    expect(duckGain.linearRampCalls.at(-1)?.time).toBeCloseTo(2.08, 6);

    engine.stop();
  });

  it("anchors at interpolated mid-ramp duck level when overridden during an active ramp", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    engine.startVamp(ctx, ctx.destination, {
      bpm: 120,
      beatsPerBar: 4,
      vampChords: [[60, 64, 67]],
      feel: "hymn",
    });

    const duckGain = mockCtx.gains[1].gain;

    // Ramp 1 -> 0.36 over [0, 0.2]
    engine.setDuckLevel(0.36, 0, 0.2);

    // Override at t = 0.05 starting at t = 0.1 (midpoint of [0, 0.2])
    mockCtx.currentTime = 0.05;
    engine.setDuckLevel(1, 0.1, 0.05);

    const lastSet = duckGain.setValueCalls.at(-1);
    expect(lastSet?.time).toBeCloseTo(0.1, 6);
    expect(lastSet?.value).toBeCloseTo(0.68, 6);
    expect(duckGain.linearRampCalls.at(-1)?.value).toBe(1);
    expect(duckGain.linearRampCalls.at(-1)?.time).toBeCloseTo(0.15, 6);

    engine.stop();
  });

  it("schedules 4 unfiltered triangle metronome clicks during count-in, routes through backing bus, and stops cleanly", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    engine.startVamp(ctx, ctx.destination, {
      bpm: 120,
      beatsPerBar: 4,
      vampChords: [
        [65, 69, 72],
        [60, 64, 67],
      ],
      feel: "oompah",
    });

    mockCtx.currentTime = 0.5;
    const entry = engine.nextCountInEntry(ctx, { minLeadSec: 0.12, minPreludeBars: 2 });
    expect(entry.countInStartAt).toBeCloseTo(4.02, 6);

    const steps: BackingCarolStep[] = Array.from({ length: 8 }, (_, idx) => ({
      startSec: idx * 0.5,
      durationSec: 0.5,
      leadMidi: 72,
      upperMidi: 77,
      bassMidi: 65,
      refrain: idx >= 4,
    }));

    engine.transitionToCarol(ctx, ctx.destination, steps, entry.carolStartAt, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "oompah",
      totalDurationSec: 4.0,
      countInStartAt: entry.countInStartAt,
    });

    const oscAfterVamp = mockCtx.oscillators.length;
    for (const t of [3.85, 4.35, 4.85, 5.35]) {
      mockCtx.currentTime = t;
      vi.advanceTimersByTime(50);
    }

    const gainByNode = new Map(mockCtx.gains.map((g) => [g.node, g]));
    const countInOscs = mockCtx.oscillators.slice(oscAfterVamp);
    const metronomeOscs = countInOscs.filter(
      (o) => o.type === "triangle" && o.connectedTo.length === 1 && gainByNode.has(o.connectedTo[0] as GainNode),
    );

    expect(metronomeOscs).toHaveLength(4);

    const expectedStarts = [4.02, 4.52, 5.02, 5.52];
    const expectedFreqs = [1760, 880, 880, 880];
    const expectedPeaks = [0.18, 0.153, 0.153, 0.153];
    const busGainRec = mockCtx.gains[0];
    const duckGainRec = mockCtx.gains[1];
    expect(duckGainRec.connectedTo).toContain(busGainRec.node);

    for (let i = 0; i < 4; i += 1) {
      const osc = metronomeOscs[i];
      expect(osc.starts[0]).toBeCloseTo(expectedStarts[i], 6);
      expect(osc.frequency.value).toBeCloseTo(expectedFreqs[i], 3);

      const voiceGainRec = gainByNode.get(osc.connectedTo[0] as GainNode)!;
      expect(voiceGainRec).toBeDefined();
      expect(voiceGainRec.connectedTo).toContain(duckGainRec.node);
      expect(voiceGainRec.gain.setValueCalls[0].value).toBeCloseTo(0.0001, 6);
      expect(voiceGainRec.gain.setValueCalls[0].time).toBeCloseTo(expectedStarts[i], 6);
      expect(voiceGainRec.gain.linearRampCalls[0].value).toBeCloseTo(expectedPeaks[i], 6);
      expect(voiceGainRec.gain.linearRampCalls[0].time).toBeCloseTo(expectedStarts[i] + 0.002, 6);
      expect(voiceGainRec.gain.expRampCalls[0].value).toBeCloseTo(0.0001, 6);
      expect(voiceGainRec.gain.expRampCalls[0].time).toBeCloseTo(expectedStarts[i] + 0.07, 6);
    }

    engine.setEnabled(false);
    expect(busGainRec.gain.targetCalls.at(-1)?.value).toBe(0);

    engine.stop();
    expect(metronomeOscs[3].stops.at(-1)).toBeCloseTo(5.35, 6);
    expect(metronomeOscs[3].disconnected).toBe(true);
    expect(gainByNode.get(metronomeOscs[3].connectedTo[0] as GainNode)?.disconnected).toBe(true);

    const oscCountAfterStop = mockCtx.oscillators.length;
    mockCtx.currentTime = 7.0;
    vi.advanceTimersByTime(300);
    expect(mockCtx.oscillators.length).toBe(oscCountAfterStop);
  });

  it("fades out sounding voices and stops future voices immediately on a second transitionToCarol(), and hard-stops fading voices on stop()", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    const steps: BackingCarolStep[] = [
      { startSec: 0.0, durationSec: 0.5, leadMidi: 72, upperMidi: 77, bassMidi: 65 },
      { startSec: 0.5, durationSec: 0.5, leadMidi: 74, upperMidi: 79, bassMidi: 67, refrain: true },
    ];

    engine.transitionToCarol(ctx, ctx.destination, steps, 0.05, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "oompah",
    });

    // Advance to t = 0.44: horizon is 0.69, so beat 0 (0.05) is sounding and beat 1 (0.55) is scheduled in the future.
    // Beat 0 bass ends at 0.45 (< 0.44 + 0.025 = 0.465), while beat 0 organ ends at 0.56 (> 0.465).
    mockCtx.currentTime = 0.44;
    vi.advanceTimersByTime(50);

    const gainByNode = new Map(mockCtx.gains.map((g) => [g.node, g]));
    // Beat 0 bass sawtooth oscillator (unique type "sawtooth" at start = 0.05)
    const soundingBassOsc = mockCtx.oscillators.find(
      (o) => o.type === "sawtooth" && Math.abs(o.starts[0] - 0.05) < 1e-6,
    )!;
    // Beat 0 organ square oscillator (unique type "square" at start = 0.05)
    const soundingOrganOsc = mockCtx.oscillators.find(
      (o) => o.type === "square" && Math.abs(o.starts[0] - 0.05) < 1e-6,
    )!;
    // Beat 1 future voices at start = 0.55 (celesta sine fund at 0.55, connected directly to voiceGain)
    const futureCelestaOsc = mockCtx.oscillators.find(
      (o) =>
        o.type === "sine" &&
        Math.abs(o.starts[0] - 0.55) < 1e-6 &&
        gainByNode.has(o.connectedTo[0] as GainNode),
    )!;

    expect(soundingBassOsc).toBeDefined();
    expect(soundingOrganOsc).toBeDefined();
    expect(futureCelestaOsc).toBeDefined();

    // Organ triangle oscillator owns onended and shares voiceGain with square via filter;
    // check celesta sine fund (at 0.05) which owns onended and connects directly to voiceGain.
    const soundingCelestaOsc = mockCtx.oscillators.find(
      (o) =>
        o.type === "sine" &&
        Math.abs(o.starts[0] - 0.05) < 1e-6 &&
        gainByNode.has(o.connectedTo[0] as GainNode),
    )!;
    expect(soundingCelestaOsc).toBeDefined();
    const celestaVoiceGain = gainByNode.get(soundingCelestaOsc.connectedTo[0] as GainNode)!;
    const futureVoiceGain = gainByNode.get(futureCelestaOsc.connectedTo[0] as GainNode)!;

    const oscCountBeforeSecondTransition = mockCtx.oscillators.length;

    // Second transitionToCarol() while mode === "carol"
    engine.transitionToCarol(ctx, ctx.destination, steps, 2.0, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "hymn",
    });

    // Future voice (>= 0.44) stops at 0.44 and disconnects immediately.
    expect(futureCelestaOsc.stops.at(-1)).toBeCloseTo(0.44, 6);
    expect(futureCelestaOsc.disconnected).toBe(true);
    expect(futureVoiceGain.disconnected).toBe(true);
    expect(futureVoiceGain.gain.setValueCalls.at(-1)).toEqual({ value: 0, time: 0.44 });

    // Sounding voices (< 0.44 && endTime > 0.44) ramp linearly to 0.0001 at Math.min(endTime, now + 0.025),
    // stop at fadeEnd + 0.005, and stay connected until onended.
    // 1) Bass: endTime = 0.05 + 0.36 + 0.03 + 0.01 = 0.45 < 0.465 -> fadeEnd = 0.45, stop = 0.455
    expect(soundingBassOsc.stops.at(-1)).toBeCloseTo(0.455, 6);
    expect(soundingBassOsc.disconnected).toBe(false);

    // 2) Celesta: endTime = 0.05 + 0.45 + 0.02 + 0.01 = 0.53 > 0.465 -> fadeEnd = 0.465, stop = 0.47
    expect(celestaVoiceGain.gain.cancelCalls.at(-1)).toBeCloseTo(0.44, 6);
    expect(celestaVoiceGain.gain.setValueCalls.at(-1)?.time).toBeCloseTo(0.44, 6);
    expect(celestaVoiceGain.gain.setValueCalls.at(-1)?.value).toBeGreaterThanOrEqual(0.0001);
    expect(celestaVoiceGain.gain.linearRampCalls.at(-1)?.value).toBeCloseTo(0.0001, 6);
    expect(celestaVoiceGain.gain.linearRampCalls.at(-1)?.time).toBeCloseTo(0.465, 6);
    expect(soundingCelestaOsc.stops.at(-1)).toBeCloseTo(0.47, 6);
    expect(soundingCelestaOsc.disconnected).toBe(false);
    expect(celestaVoiceGain.disconnected).toBe(false);

    // 3) Organ: endTime = 0.56 > 0.465 -> fadeEnd = 0.465, stop = 0.47
    expect(soundingOrganOsc.stops.at(-1)).toBeCloseTo(0.47, 6);
    expect(soundingOrganOsc.disconnected).toBe(false);

    // Firing onended on celesta cleans up its nodes after the fade.
    soundingCelestaOsc.onended?.();
    expect(soundingCelestaOsc.disconnected).toBe(true);
    expect(celestaVoiceGain.disconnected).toBe(true);

    // Calling engine.stop() mid-fade hard-stops remaining fading voices at now and disconnects immediately.
    mockCtx.currentTime = 0.45;
    expect(mockCtx.oscillators.length).toBe(oscCountBeforeSecondTransition);
    engine.stop();
    expect(soundingOrganOsc.stops.at(-1)).toBeCloseTo(0.45, 6);
    expect(soundingOrganOsc.disconnected).toBe(true);
  });

  it("uses explicit countInChord on a second transitionToCarol() instead of C-major DEFAULT_CHORD", () => {
    vi.useFakeTimers();

    const mockCtx = new MockBackingAudioContext();
    const ctx = mockCtx as unknown as AudioContext;
    const engine = new MidiBackingEngine();
    const steps: BackingCarolStep[] = [
      { startSec: 0.0, durationSec: 0.5, leadMidi: 72, upperMidi: 77, bassMidi: 65 },
    ];

    engine.transitionToCarol(ctx, ctx.destination, steps, 0.05, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "oompah",
    });

    mockCtx.currentTime = 0.2;
    const oscBeforeSecond = mockCtx.oscillators.length;

    // Second transitionToCarol() while mode === "carol" with F-major countInChord [65, 69, 72]
    engine.transitionToCarol(ctx, ctx.destination, steps, 2.2, {
      bpm: 120,
      beatsPerBar: 4,
      feel: "hymn",
      countInStartAt: 0.2,
      countInChord: [65, 69, 72],
    });

    const countInOscs = mockCtx.oscillators.slice(oscBeforeSecond);
    const freqs = countInOscs.map((o) => o.frequency.value);

    // Organ chord uses [65, 69, 72] (F4, A4, C5), NOT C-major DEFAULT_CHORD [60, 64, 67] (C4, E4, G4)
    expect(freqs.some((f) => Math.abs(f - midiToHz(65)) < 0.01)).toBe(true);
    expect(freqs.some((f) => Math.abs(f - midiToHz(69)) < 0.01)).toBe(true);
    expect(freqs.some((f) => Math.abs(f - midiToHz(72)) < 0.01)).toBe(true);
    expect(freqs.some((f) => Math.abs(f - midiToHz(60)) < 0.01)).toBe(false);
    expect(freqs.some((f) => Math.abs(f - midiToHz(64)) < 0.01)).toBe(false);
    expect(freqs.some((f) => Math.abs(f - midiToHz(67)) < 0.01)).toBe(false);

    // Celesta count-in chime starts on 77 (F5) for F major instead of 79 (G5) for C major
    expect(freqs.some((f) => Math.abs(f - midiToHz(77)) < 0.01)).toBe(true);

    engine.stop();
  });
});

describe("computeCountInEntry", () => {
  it("waits for minPreludeBars and completes the current prelude bar in 4/4 and 3/4", () => {
    // 4/4 at 120 BPM => beat = 0.5s, bar = 2.0s
    const early4 = computeCountInEntry(0.4, 0.02, 120, 4, {
      minLeadSec: 0.12,
      minPreludeBars: 2,
    });
    expect(early4.countInBeats).toBe(4);
    expect(early4.beatSec).toBeCloseTo(0.5, 9);
    expect(early4.countInStartAt).toBeCloseTo(0.02 + 2 * 2.0, 9);
    expect(early4.carolStartAt).toBeCloseTo(early4.countInStartAt + 2.0, 9);
    expect(early4.countInStartAt).toBeGreaterThanOrEqual(0.4 + 0.12);

    // Mid-bar 2 (t = 4.6s): finishes full bar 2, enters count-in on bar 3 (6.02s)
    const midBar4 = computeCountInEntry(4.6, 0.02, 120, 4, {
      minLeadSec: 0.12,
      minPreludeBars: 2,
    });
    expect(midBar4.countInStartAt).toBeCloseTo(0.02 + 3 * 2.0, 9);
    expect(midBar4.carolStartAt).toBeCloseTo(midBar4.countInStartAt + 2.0, 9);

    // Too close to bar 2 boundary (3.95 + 0.12 = 4.07 > 4.02): finishes bar 2 and starts count-in at bar 3
    const nearBoundary = computeCountInEntry(3.95, 0.02, 120, 4, {
      minLeadSec: 0.12,
      minPreludeBars: 2,
    });
    expect(nearBoundary.countInStartAt).toBeCloseTo(0.02 + 3 * 2.0, 9);
    expect(nearBoundary.countInStartAt).toBeGreaterThanOrEqual(3.95 + 0.12);

    // 3/4 at 90 BPM => beat = 2/3s, bar = 2.0s
    const barSec3 = (60 / 90) * 3;
    for (const now of [0.1, 1.5, 3.8, 4.0, 5.1, 7.2]) {
      const entry = computeCountInEntry(now, 0.25, 90, 3, {
        minLeadSec: 0.1,
        minPreludeBars: 2,
      });
      expect(entry.countInBeats).toBe(3);
      expect(entry.beatSec).toBeCloseTo(60 / 90, 9);
      expect(entry.countInStartAt).toBeGreaterThanOrEqual(now + 0.1 - 1e-12);
      const bars = (entry.countInStartAt - 0.25) / barSec3;
      expect(Math.round(bars)).toBeGreaterThanOrEqual(2);
      expect(Math.abs(bars - Math.round(bars))).toBeLessThan(1e-9);
      expect(entry.carolStartAt - entry.countInStartAt).toBeCloseTo(barSec3, 9);
    }
  });
});

describe("buildCountInEvents", () => {
  it("builds beat-aligned sleigh, ascending celesta chimes, upbeat shimmer, and warm organ pad for 4/4", () => {
    const bpm = 120;
    const beatSec = 60 / bpm;
    const barSec = beatSec * 4;
    const events = buildCountInEvents(bpm, 4);

    const sleighs = events.filter((e) => e.instrument === "sleigh");
    const celestas = events.filter((e) => e.instrument === "celesta");
    const organs = events.filter((e) => e.instrument === "organ");

    expect(sleighs.map((e) => e.timeSec)).toEqual([0, 0.5, 1.0, 1.5, 1.75]);
    expect(sleighs[0].velocity).toBeCloseTo(0.96, 6);
    expect(sleighs[1].velocity).toBeGreaterThanOrEqual(0.78);
    expect(sleighs[3].velocity).toBeLessThanOrEqual(0.92);

    expect(celestas.map((e) => e.timeSec)).toEqual([0, 0.5, 1.0, 1.5]);
    expect(celestas.map((e) => e.midi)).toEqual([79, 81, 83, 84]);
    expect(organs.length).toBeGreaterThanOrEqual(3);
    expect(organs[0].timeSec).toBe(0);

    for (const ev of events) {
      expect(ev.timeSec).toBeGreaterThanOrEqual(0);
      expect(ev.timeSec).toBeLessThan(barSec);
      expect(ev.durationSec).toBeGreaterThan(0);
      expect(ev.velocity).toBeGreaterThan(0);
      expect(ev.velocity).toBeLessThanOrEqual(1);
    }
  });

  it("builds 3 beat-aligned sleigh and celesta chimes matching leadInChord in 3/4", () => {
    const bpm = 90;
    const beatSec = 60 / bpm;
    const barSec = beatSec * 3;
    const events = buildCountInEvents(bpm, 3, [65, 69, 72]);

    const sleighs = events.filter((e) => e.instrument === "sleigh");
    const celestas = events.filter((e) => e.instrument === "celesta");
    const organs = events.filter((e) => e.instrument === "organ");

    expect(sleighs.length).toBe(4); // beats 0, 1, 2 + upbeat 2.5
    expect(sleighs[0].timeSec).toBeCloseTo(0, 9);
    expect(sleighs[1].timeSec).toBeCloseTo(beatSec, 9);
    expect(sleighs[2].timeSec).toBeCloseTo(2 * beatSec, 9);
    expect(sleighs[3].timeSec).toBeCloseTo(2.5 * beatSec, 9);
    expect(sleighs[0].velocity).toBeCloseTo(0.96, 6);

    expect(celestas.length).toBe(3);
    expect(celestas[0].timeSec).toBeCloseTo(0, 9);
    expect(celestas[1].timeSec).toBeCloseTo(beatSec, 9);
    expect(celestas[2].timeSec).toBeCloseTo(2 * beatSec, 9);
    expect(celestas[0].midi).toBeLessThan(celestas[1].midi);
    expect(celestas[1].midi).toBeLessThan(celestas[2].midi);
    expect(organs.length).toBeGreaterThanOrEqual(3);

    for (const ev of events) {
      expect(ev.timeSec).toBeGreaterThanOrEqual(0);
      expect(ev.timeSec).toBeLessThan(barSec);
    }
  });

  it("emits 4 metronome clicks for 4/4 at 120 BPM with accented Beat 1 and none on the upbeat", () => {
    const events = buildCountInEvents(120, 4);
    const clicks = events.filter((e) => e.instrument === "metronome");

    expect(clicks).toHaveLength(4);
    expect(clicks.map((e) => e.timeSec)).toEqual([0, 0.5, 1.0, 1.5]);
    expect(clicks.some((e) => Math.abs(e.timeSec - 1.75) < 1e-9)).toBe(false);
    expect(clicks[0]).toEqual({
      instrument: "metronome",
      timeSec: 0,
      midi: 93,
      velocity: 1,
      durationSec: 0.06,
    });
    expect(clicks.slice(1)).toEqual([
      { instrument: "metronome", timeSec: 0.5, midi: 81, velocity: 0.85, durationSec: 0.06 },
      { instrument: "metronome", timeSec: 1.0, midi: 81, velocity: 0.85, durationSec: 0.06 },
      { instrument: "metronome", timeSec: 1.5, midi: 81, velocity: 0.85, durationSec: 0.06 },
    ]);
  });

  it("emits 3 metronome clicks for 3/4 at 90 BPM with accented Beat 1", () => {
    const beatSec = 60 / 90;
    const events = buildCountInEvents(90, 3, [65, 69, 72]);
    const clicks = events.filter((e) => e.instrument === "metronome");

    expect(clicks).toHaveLength(3);
    expect(clicks[0].timeSec).toBeCloseTo(0, 9);
    expect(clicks[1].timeSec).toBeCloseTo(beatSec, 9);
    expect(clicks[2].timeSec).toBeCloseTo(2 * beatSec, 9);
    expect(clicks[0]).toMatchObject({ midi: 93, velocity: 1, durationSec: 0.06 });
    expect(clicks[1]).toMatchObject({ midi: 81, velocity: 0.85, durationSec: 0.06 });
    expect(clicks[2]).toMatchObject({ midi: 81, velocity: 0.85, durationSec: 0.06 });
  });
});
