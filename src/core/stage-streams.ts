/**
 * Per-stage random streams for one generated word (#556).
 *
 * The caller's stream (`options.rand`, or the seeded stream from
 * `options.seed`) gives each word one {@link StreamKey}. Every stage that draws
 * then gets its own Mulberry32 stream, seeded from that key, the stage name and
 * the root attempt. A change to how one stage draws leaves the draws of every
 * other stage unchanged. See `docs/stage-random-streams.md`.
 *
 * Internal: none of this is part of the package's public API, so the
 * derivation can change with a new {@link STAGE_STREAM_SCHEME}.
 */
import { createSeededRng, type RNG } from "../utils/random.js";

/**
 * Version of the derivation recorded in the trace: how the key is drawn, how a
 * stage name is hashed, how the index is numbered and the fold. Bump it when
 * any of these changes, since every stream then changes. Adding, renaming or
 * splitting a stage changes only that stage's streams under the same
 * derivation, and does not bump it. The known-answer vectors in
 * `stage-streams.test.ts` pin it: changing an existing vector's value needs a
 * new scheme.
 */
export const STAGE_STREAM_SCHEME = "stage-streams/1";

/**
 * Stages that draw once per word, before the attempt loop. The affix plan has its
 * own stream so that affix changes leave the root length and edge draws alone.
 */
export const WORD_STAGES = ["set_constraints", "plan_morphology", "plan_second_suffix", "engine_word"] as const;

/**
 * Stages that draw for one root attempt. The finishing stage
 * (`render_pronunciation` of an affixed word) runs for the selected attempt
 * and uses its stream. The order they run in depends on the kind of word;
 * `src/test-support/stage-run-order.ts` records it.
 */
export const ATTEMPT_STAGES = [
  "plan_shape", "select_segments", "adjust_boundary", "repair_vowel_hiatus", "assign_stress", "post_stress_repair",
  "preview_morphology", "spell", "render_pronunciation",
] as const;

export type WordStage = (typeof WORD_STAGES)[number];
export type AttemptStage = (typeof ATTEMPT_STAGES)[number];
export type Stage = WordStage | AttemptStage;

/** One stream of a word: a word stage's, or an attempt stage's on root attempt `attempt` (0-based). */
export type StreamId =
  | { readonly stage: WordStage; readonly attempt?: undefined }
  | { readonly stage: AttemptStage; readonly attempt: number };

/** Two 32-bit words drawn from a caller's stream; it keys every stage stream of one word. */
export interface StreamKey {
  readonly hi: number;
  readonly lo: number;
}

const UINT32_RANGE = 4294967296;

function drawUint32(rand: RNG): number {
  const r = rand();
  if (!(r >= 0 && r < 1)) throw new RangeError(`RNG must return a value in [0, 1), got ${r}`);
  return Math.floor(r * UINT32_RANGE) >>> 0;
}

/**
 * Draw a {@link StreamKey} from `rand`, `hi` then `lo`. This takes exactly two
 * draws, whatever `rand` is, so the caller's stream advances by a fixed amount.
 * Throws a `RangeError` when a draw is outside [0, 1).
 */
export function drawStreamKey(rand: RNG): StreamKey {
  const hi = drawUint32(rand);
  return { hi, lo: drawUint32(rand) };
}

/** MurmurHash3's 32-bit finaliser: a bijection that spreads every input bit. */
function fmix32(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 32-bit FNV-1a hash of a stage name's UTF-16 code units. */
function hashStage(stage: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < stage.length; i++) h = Math.imul(h ^ stage.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

function fold(h: number, input: number): number {
  return fmix32(((h ^ input) + 0x9e3779b9) | 0);
}

const WORD_STAGE_INDEX = new Map<string, number>(WORD_STAGES.map((stage, index) => [stage, index]));
const ATTEMPT_STAGE_INDEX = new Map<string, number>(ATTEMPT_STAGES.map((stage, index) => [stage, index]));
const STAGE_SEED_PREFIX = new Map<string, number>(
  [...WORD_STAGES, ...ATTEMPT_STAGES].map((stage) => [stage, fold(0x811c9dc5, hashStage(stage))]),
);
const INLINE_ATTEMPT_SLOTS = 20;

/**
 * Seed of `stage`'s stream at `index` under `key`. Each 32-bit input is folded
 * in with `h = fmix32((h ^ input) + 0x9e3779b9)`, starting from the FNV offset
 * basis. The stage and index go in first: folding the key first would squeeze
 * it to 32 bits shared by every stream, so two keys that met there would give
 * two identical words. Folded last, the key reaches each stream's seed through
 * a different 64-to-32-bit map, and a seed collision in one stream does not
 * repeat in the others.
 */
export function deriveStreamSeed(key: StreamKey, stage: Stage, index: number): number {
  const prefix = STAGE_SEED_PREFIX.get(stage) ?? fold(0x811c9dc5, hashStage(stage));
  return fold(fold(fold(prefix, index), key.hi), key.lo);
}

/** An RNG for code that must not draw; a draw throws with `message`. */
export function noDraws(message: string): RNG {
  return () => {
    throw new Error(message);
  };
}

/**
 * What a word's context holds between stages. Drawing from it is a bug: run
 * the code inside {@link inStage} in `src/core/generate.ts`.
 */
export const BETWEEN_STAGES: RNG = noDraws(
  "Code between generation stages drew a random number; run it inside inStage(context, stage, ...) in src/core/generate.ts.",
);

/** One attempt's streams. A stage resumes its own stream each time it runs. */
export type AttemptStreams = (stage: AttemptStage) => RNG;

/** The random streams of one generated word. Each resumes where it left off. */
export interface WordStreams {
  readonly key: StreamKey;
  word(stage: WordStage): RNG;
  /**
   * A fresh stream at the same seed as {@link word}. Used for `engine_word` so
   * each root attempt sees the same per-word draws (templates stay fixed across
   * retries).
   */
  freshWord(stage: WordStage): RNG;
  attempt(attempt: number): AttemptStreams;
  /** Replay a selected attempt from its original seeds without advancing its live streams. */
  freshAttempt(attempt: number): AttemptStreams;
}

/** A context whose random streams travel with it: one root attempt's. */
export interface StreamContext {
  rand: RNG;
  readonly streams: AttemptStreams;
}

/**
 * Run `run` with `context.rand` bound to the attempt's `stage` stream, then
 * bind {@link BETWEEN_STAGES} again, so outside every `inStage` a draw throws.
 * Stages do not nest: calling it inside another stage throws.
 */
export function inStage<T>(context: StreamContext, stage: AttemptStage, run: () => T): T {
  if (context.rand !== BETWEEN_STAGES) {
    throw new Error(`inStage(context, "${stage}", ...) ran inside another stage; stages do not nest.`);
  }
  context.rand = context.streams(stage);
  try {
    return run();
  } finally {
    context.rand = BETWEEN_STAGES;
  }
}

/**
 * @internal Test hook: sees every draw of a stream made while it is set, and returns the
 * value the stage receives. Only `src/test-support/stage-stream-probe.ts` sets
 * it. Internal, and synchronous only: it applies to streams made during `run`.
 */
export type StageDrawHook = (stream: StreamId, r: number) => number;

let drawHook: StageDrawHook | undefined;

/**
 * Run `run` with `hook` on every stream it makes, after any hook already set.
 * For tests and fixtures only.
 */
export function withStageDrawHook<T>(hook: StageDrawHook, run: () => T): T {
  const outer = drawHook;
  drawHook = outer ? (stream, r) => hook(stream, outer(stream, r)) : hook;
  try {
    return run();
  } finally {
    drawHook = outer;
  }
}

/** A word stage's stream is at index 0, and root attempt `attempt`'s at `attempt + 1`. */
function createStream(key: StreamKey, stream: StreamId): RNG {
  const rng = createSeededRng(deriveStreamSeed(key, stream.stage, stream.attempt === undefined ? 0 : stream.attempt + 1));
  const hook = drawHook;
  if (!hook) return rng;
  return () => hook(stream, rng());
}

function createIndexedAttemptStreams(key: StreamKey, attempt: number): AttemptStreams {
  const slots = new Array<RNG | undefined>(ATTEMPT_STAGES.length);
  let overflow: Map<string, RNG> | undefined;
  return (stage: AttemptStage): RNG => {
    const idx = ATTEMPT_STAGE_INDEX.get(stage);
    if (idx !== undefined) {
      let rng = slots[idx];
      if (rng === undefined) {
        rng = createStream(key, { stage, attempt });
        slots[idx] = rng;
      }
      return rng;
    }
    if (!overflow) overflow = new Map();
    let rng = overflow.get(stage);
    if (rng === undefined) {
      rng = createStream(key, { stage, attempt });
      overflow.set(stage, rng);
    }
    return rng;
  };
}

/**
 * Build a word's stage streams directly from a pre-drawn {@link StreamKey}.
 */
export function createWordStreamsFromKey(key: StreamKey): WordStreams {
  const wordSlots = new Array<RNG | undefined>(WORD_STAGES.length);
  const attemptSlots = new Array<AttemptStreams | undefined>(INLINE_ATTEMPT_SLOTS);
  let wordOverflow: Map<string, RNG> | undefined;
  let attemptOverflow: Map<number, AttemptStreams> | undefined;
  const freshAttempt = (attempt: number): AttemptStreams => createIndexedAttemptStreams(key, attempt);
  return {
    key,
    word: (stage: WordStage): RNG => {
      const idx = WORD_STAGE_INDEX.get(stage);
      if (idx !== undefined) {
        let rng = wordSlots[idx];
        if (rng === undefined) {
          rng = createStream(key, { stage });
          wordSlots[idx] = rng;
        }
        return rng;
      }
      if (!wordOverflow) wordOverflow = new Map();
      let rng = wordOverflow.get(stage);
      if (rng === undefined) {
        rng = createStream(key, { stage });
        wordOverflow.set(stage, rng);
      }
      return rng;
    },
    freshWord: (stage: WordStage) => createStream(key, { stage }),
    attempt: (attempt: number): AttemptStreams => {
      if (attempt >= 0 && attempt < INLINE_ATTEMPT_SLOTS) {
        let streams = attemptSlots[attempt];
        if (streams === undefined) {
          streams = createIndexedAttemptStreams(key, attempt);
          attemptSlots[attempt] = streams;
        }
        return streams;
      }
      if (!attemptOverflow) attemptOverflow = new Map();
      let streams = attemptOverflow.get(attempt);
      if (streams === undefined) {
        streams = createIndexedAttemptStreams(key, attempt);
        attemptOverflow.set(attempt, streams);
      }
      return streams;
    },
    freshAttempt,
  };
}

/**
 * Draw one word's stream key from `rand` (two draws) and return its stage
 * streams.
 */
export function createWordStreams(rand: RNG): WordStreams {
  return createWordStreamsFromKey(drawStreamKey(rand));
}

/** The key as 16 hex digits, as recorded in the trace. */
export function formatStreamKey({ hi, lo }: StreamKey): string {
  return hi.toString(16).padStart(8, "0") + lo.toString(16).padStart(8, "0");
}
