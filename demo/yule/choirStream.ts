import type { TelemetryMessage } from "../vocal/chimera/worklet/protocol.ts";

/**
 * One voice's audio as the synth worker renders it, so playback can start
 * before the worker finishes. The worker sends its samples in order, half a
 * second at a time; a stream is ready to play once the rest will arrive
 * before playback reaches it.
 */

/** how far rendering stays ahead of playback, at the least */
export const GUARD_SEC = 1.5;
/** how much slower than its pace so far the rest may render */
export const RATE_MARGIN = 1.25;
/** how long two segments overlap, fading one into the other */
export const OVERLAP_SAMPLES = 256;
/**
 * The shortest segment worth a source of its own: a second, so the audio
 * graph changes rarely while the song plays.
 */
const MIN_SEGMENT_SAMPLES = 32000;

export type StreamState = "rendering" | "done" | "aborted" | "failed";

/** what the choir's faces read while a voice plays */
export interface TelemetrySource {
  readonly frames: readonly TelemetryMessage[];
  readonly telemetryHz: number;
}

/**
 * How many seconds must be rendered before playback can start, if the rest
 * renders at `rate` seconds of audio per second: enough that rendering stays
 * `GUARD_SEC` ahead until the end.
 */
export function secondsNeeded(totalSec: number, rate: number): number {
  const pace = rate / RATE_MARGIN;
  const needed = pace >= 1 ? GUARD_SEC : totalSec - pace * (totalSec - GUARD_SEC);
  return Math.min(totalSec, Math.max(GUARD_SEC, needed));
}

export class PartStream implements TelemetrySource {
  pcm = new Float32Array(0);
  /** samples received */
  filled = 0;
  /** samples the job will make: known with the first chunk */
  totalSamples = 0;
  readonly frames: TelemetryMessage[] = [];
  telemetryHz: number;
  state: StreamState = "rendering";
  error: Error | null = null;

  private readonly startedMs: number;
  private readonly listeners = new Set<() => void>();

  constructor(
    readonly sampleRate: number,
    telemetryHz: number,
    private readonly now: () => number,
  ) {
    this.telemetryHz = telemetryHz;
    this.startedMs = now();
  }

  get totalSec(): number {
    return this.totalSamples / this.sampleRate;
  }

  append(
    pcm: Float32Array,
    frames: readonly TelemetryMessage[],
    telemetryHz: number,
    totalSamples: number,
  ): void {
    if (this.state !== "rendering") return;
    this.totalSamples = Math.max(totalSamples, this.filled + pcm.length);
    this.take(pcm, frames, telemetryHz);
    this.notify();
  }

  finish(pcm: Float32Array, frames: readonly TelemetryMessage[], telemetryHz: number): void {
    if (this.state !== "rendering") return;
    this.totalSamples = this.filled + pcm.length;
    this.take(pcm, frames, telemetryHz);
    this.state = "done";
    this.notify();
  }

  abort(): void {
    if (this.state !== "rendering") return;
    this.state = "aborted";
    this.notify();
  }

  fail(error: Error): void {
    if (this.state !== "rendering") return;
    this.state = "failed";
    this.error = error;
    this.notify();
  }

  /** whether playback started now would never catch up with rendering */
  ready(): boolean {
    return this.readiness() >= 1;
  }

  /** how far the stream is towards ready, from 0 to 1 */
  readiness(): number {
    if (this.state === "done") return 1;
    if (this.filled === 0) return 0;
    const renderedSec = this.filled / this.sampleRate;
    const elapsedSec = Math.max(1e-3, (this.now() - this.startedMs) / 1000);
    return Math.min(1, renderedSec / secondsNeeded(this.totalSec, renderedSec / elapsedSec));
  }

  /** how much of the job has arrived, from 0 to 1 */
  received(): number {
    if (this.state === "done") return 1;
    return this.totalSamples > 0 ? this.filled / this.totalSamples : 0;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private take(pcm: Float32Array, frames: readonly TelemetryMessage[], telemetryHz: number): void {
    if (this.pcm.length < this.totalSamples) {
      const grown = new Float32Array(this.totalSamples);
      grown.set(this.pcm.subarray(0, this.filled));
      this.pcm = grown;
    }
    this.pcm.set(pcm, this.filled);
    this.filled += pcm.length;
    for (const frame of frames) this.frames.push(frame);
    this.telemetryHz = telemetryHz;
  }

  private notify(): void {
    for (const listener of [...this.listeners]) listener();
  }
}

/**
 * Resolves true once every stream passes `test`, false if one is aborted
 * first, and rejects if one fails. `onChange` runs whenever a stream changes.
 */
export function whenAll(
  streams: readonly PartStream[],
  test: (stream: PartStream) => boolean,
  onChange?: () => void,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const unsubscribes: Array<() => void> = [];
    let settled = false;
    const settle = (finish: () => void) => {
      settled = true;
      for (const unsubscribe of unsubscribes) unsubscribe();
      finish();
    };
    const check = () => {
      if (settled) return;
      onChange?.();
      const failed = streams.find((stream) => stream.state === "failed");
      if (failed) return settle(() => reject(failed.error));
      if (streams.some((stream) => stream.state === "aborted")) return settle(() => resolve(false));
      if (streams.every(test)) settle(() => resolve(true));
    };
    for (const stream of streams) unsubscribes.push(stream.subscribe(check));
    check();
  });
}

/**
 * A stretch of a stream to play from one buffer. Samples `from` to `to`; the
 * next segment starts `OVERLAP_SAMPLES` before `to`, and the two cross-fade
 * there, so their sum is the stream itself.
 */
export interface Segment {
  readonly from: number;
  readonly to: number;
  readonly fadeIn: boolean;
  readonly fadeOut: boolean;
  readonly last: boolean;
}

/** The next segment to play from sample `next`, or null until more arrives. */
export function nextSegment(next: number, filled: number, done: boolean): Segment | null {
  if (done) {
    return next < filled ? { from: next, to: filled, fadeIn: next > 0, fadeOut: false, last: true } : null;
  }
  if (filled - OVERLAP_SAMPLES - next < MIN_SEGMENT_SAMPLES) return null;
  return { from: next, to: filled, fadeIn: next > 0, fadeOut: true, last: false };
}

/** where the segment after `segment` starts */
export function segmentEnd(segment: Segment): number {
  return segment.last ? segment.to : segment.to - OVERLAP_SAMPLES;
}

/** The segment's samples, with its cross-fades applied. */
export function segmentSamples(pcm: Float32Array, segment: Segment): Float32Array {
  const data = pcm.slice(segment.from, segment.to);
  const fade = Math.min(OVERLAP_SAMPLES, data.length);
  for (let i = 0; i < fade; i += 1) {
    const rise = (i + 0.5) / OVERLAP_SAMPLES;
    if (segment.fadeIn) data[i] *= rise;
    if (segment.fadeOut) data[data.length - fade + i] *= 1 - rise;
  }
  return data;
}
