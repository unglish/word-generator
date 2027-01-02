/**
 * The random streams of one word. The caller's stream gives each word one
 * {@link StreamKey}. Every stage then draws from its own stream, seeded from that
 * key, the stage's name and the root attempt, so a change to how one stage draws
 * leaves every other stage's draws alone. See docs/stage-random-streams.md.
 */
import { createSeededRng, type RNG } from "../utils/random.js";

/** Recorded in the trace. Change it with the derivation below, since every seed then gives other words. */
export const STAGE_STREAM_SCHEME = "stage-streams/1";

/** Stages that draw once per word, before any root. */
type WordStage = "set_constraints" | "plan_morphology" | "plan_second_suffix";
/** Stages that draw for one root attempt. */
type AttemptStage =
  | "plan_shape" | "select_segments" | "adjust_boundary" | "repair_vowel_hiatus" | "assign_stress" | "post_stress_repair"
  | "preview_morphology" | "spell" | "render_pronunciation";

/** Each stage's stream, which resumes where the stage left off. */
export type Streams<Stage extends string> = (stage: Stage) => RNG;
export type WordStreams = Streams<WordStage>;
export type AttemptStreams = Streams<AttemptStage>;

/** Two 32-bit numbers that decide everything about one word. */
export interface StreamKey {
  readonly hi: number;
  readonly lo: number;
}

function drawUint32(rand: RNG): number {
  const value = rand();
  if (!(value >= 0 && value < 1)) throw new RangeError(`RNG must return a value in [0, 1), got ${value}`);
  return Math.floor(value * 2 ** 32) >>> 0;
}

/** Takes exactly two draws, whatever `rand` is. */
export function drawStreamKey(rand: RNG): StreamKey {
  const hi = drawUint32(rand);
  return { hi, lo: drawUint32(rand) };
}

/** The key as 16 hex digits. */
export const formatStreamKey = ({ hi, lo }: StreamKey): string =>
  [hi, lo].map((part) => part.toString(16).padStart(8, "0")).join("");

/** MurmurHash3's 32-bit finaliser: a bijection that spreads every input bit. */
function fmix32(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

const fold = (h: number, input: number): number => fmix32(((h ^ input) + 0x9e3779b9) | 0);

const OFFSET_BASIS = 0x811c9dc5;
const prefixes = new Map<string, number>();

/** The stage's name hashed with FNV-1a, as every seed of that stage starts. */
function stagePrefix(stage: string): number {
  let prefix = prefixes.get(stage);
  if (prefix === undefined) {
    let h = OFFSET_BASIS;
    for (let i = 0; i < stage.length; i++) h = Math.imul(h ^ stage.charCodeAt(i), 0x01000193);
    prefixes.set(stage, prefix = fold(OFFSET_BASIS, h >>> 0));
  }
  return prefix;
}

/**
 * The key goes in last. Folded first, it would be squeezed to 32 bits that every
 * stream shares, and two keys that met there would give two identical words.
 */
export const deriveStreamSeed = (key: StreamKey, stage: string, index: number): number =>
  fold(fold(fold(stagePrefix(stage), index), key.hi), key.lo);

function createStreams<Stage extends string>(key: StreamKey, index: number): Streams<Stage> {
  const started = new Map<Stage, RNG>();
  return (stage) => {
    let stream = started.get(stage);
    if (!stream) started.set(stage, stream = createSeededRng(deriveStreamSeed(key, stage, index)));
    return stream;
  };
}

export const createWordStreams = (key: StreamKey): WordStreams => createStreams(key, 0);
/** Calling this again for the same attempt replays its draws. */
export const createAttemptStreams = (key: StreamKey, attempt: number): AttemptStreams => createStreams(key, attempt + 1);
