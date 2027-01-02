/**
 * Align each root's sounds with its letters (#604 W3).
 *
 * The aligner learns letter groups from the data by expectation maximisation,
 * in the style of m2m-aligner. It knows nothing about English spelling: no
 * grapheme inventory, no vowel letters. It reads only each root's letters, its
 * sounds and the syllable slot and stress of each sound.
 *
 * A pair is one of three kinds. Every letter and every sound belongs to
 * exactly one pair, so a silent letter joins a neighbouring group.
 *
 * - `group`: 1 to 4 letters spell one sound, as `igh` spells /aɪ/.
 * - `span`: one letter spells 2 sounds, as `x` spells /k s/.
 * - `swap`: two letters spell two sounds in the reverse order, as `le` spells
 *   /ə l/. It counts as those two one-letter groups, so it wins only where the
 *   crossed reading is likelier than the straight one. It is allowed wherever
 *   an unstressed nucleus is followed by a coda sound of the same syllable,
 *   which covers CMU's syllabic consonants and some other rimes.
 *
 * The weight of an alignment is a product of three kinds of learned choice:
 *
 * - For each pair, which letters spell its sounds.
 * - Where each pair starts, whether one letter spells both the sound there and
 *   the next one. /j u/ is mostly one letter, /u tʃ/ almost never, so `u` keeps
 *   both sounds of /j u/ in `future`.
 * - For every gap between two adjacent letters, whether it falls between two
 *   pairs. `ll` and `ey` are mostly one group in other roots, so `ball` keeps
 *   `ll` and `honey` keeps `ey`.
 *
 * The gaps count the letters a second time, so the weight is a score, not a
 * probability; the fit re-estimates each choice from expected counts all the
 * same.
 *
 * Stage 1 fits without `span` pairs, and starts with every alignment of a root
 * equally likely. Roots that need a `span` pair take no part in it. Stage 2
 * adds them at a small weight and refits on every root. Fitting `span` pairs
 * from the start lets a rare sound sequence take a single letter at no cost,
 * as `p` for /s aɪ/ in psychology.
 */
import { ensure } from "./tallies.js";

export const ALIGNMENT_VERSION = "writer-alignment-v2";
/** `eigh`, `ough` and `augh` need 4 letters for one sound. */
export const MAX_LETTERS = 4;
const ITERATIONS = 20;

export type Slot = "onset" | "nucleus" | "coda";
export type StressLevel = "primary" | "secondary" | "unstressed";

export interface AlignmentSound {
  sound: string;
  syllable: number;
  slot: Slot;
  stress: StressLevel;
}
export interface Pair<S> {
  letters: string;
  sounds: S[];
}
export interface FitIteration {
  stage: 1 | 2;
  iteration: number;
  /** Sum of the log total weight over the roots that have an alignment. A score, not a likelihood. */
  logScore: number;
  /** Roots with no alignment at this stage. */
  unaligned: number;
}

/** One way a choice can go. Its share is its expected count over that of every outcome of the same choice. */
interface Outcome {
  kind: keyof typeof UNSEEN;
  choice: number;
}
/** The share of an outcome when its choice never came up: letters nobody used, no shared letter, and an even gap. */
const UNSEEN = { letters: 0, shared: 0, apart: 1, cut: 0.5, inside: 0.5 } as const;

/** Numbers the outcomes and the choices they belong to, in the order they are first seen. */
class Outcomes {
  readonly list: Outcome[] = [];
  private readonly ids = new Map<string, number>();
  private readonly choices = new Map<string, number>();

  id(kind: Outcome["kind"], choice: string, letters = ""): number {
    return ensure(this.ids, `${kind}\t${choice}\t${letters}`, () =>
      this.list.push({ kind, choice: ensure(this.choices, choice, () => this.choices.size) }) - 1);
  }

  find(kind: Outcome["kind"], choice: string): number | undefined {
    return this.ids.get(`${kind}\t${choice}\t`);
  }
}

/** A pair that can end at a cell: the cell it starts from and the outcomes that make up its weight. */
interface Edge {
  from: number;
  to: number;
  outcomes: number[];
}
/** Every candidate pair of one root. Cell (letters used, sounds used) is numbered i * (sounds + 1) + j. */
interface Lattice {
  end: number;
  /**
   * Ordered by the cell they end at, so every edge into a cell comes before every edge out of it.
   * For one cell: groups by letter count, then the span, then the swap. Decoding keeps the first of equal scores.
   */
  edges: Edge[];
}

/** A swap may start at sound j: an unstressed nucleus with a coda sound of its syllable next. */
export function swapMayStart(sounds: readonly AlignmentSound[], j: number): boolean {
  const first = sounds[j], second = sounds[j + 1];
  return first?.slot === "nucleus" && first.stress === "unstressed"
    && second?.slot === "coda" && second.syllable === first.syllable;
}

function buildLattice(letters: string, sounds: readonly AlignmentSound[], outcomes: Outcomes): Lattice {
  const width = sounds.length + 1;
  const spells = (from: number, to: number, ...spelled: AlignmentSound[]) =>
    outcomes.id("letters", `sounds ${spelled.map(({ sound }) => sound).join(" ")}`, letters.slice(from, to));
  /** Whether one letter spells sound j and the next one too. The last sound has no choice. */
  const starts = (j: number, kind: "shared" | "apart") =>
    j + 1 < sounds.length ? [outcomes.id(kind, `span ${sounds[j].sound} ${sounds[j + 1].sound}`)] : [];
  /** The gaps of letters from `from` to `to`: those inside the pair, and the one that ends it. */
  const gaps = (from: number, to: number) => Array.from({ length: to - from }, (_, k) => from + k + 1)
    .filter(at => at < letters.length)
    .map(at => outcomes.id(at < to ? "inside" : "cut", `gap ${letters.slice(at - 1, at + 1)}`));

  const edges: Edge[] = [];
  const reached = new Set([0]);
  for (let i = 1; i <= letters.length; i++) {
    for (let j = 1; j <= sounds.length; j++) {
      const to = i * width + j;
      const add = (usedLetters: number, usedSounds: number, choices: () => number[]) => {
        const from = to - usedLetters * width - usedSounds;
        if (!reached.has(from)) return;
        reached.add(to);
        edges.push({ from, to, outcomes: [...choices(), ...gaps(i - usedLetters, i)] });
      };
      for (let used = 1; used <= Math.min(MAX_LETTERS, i); used++) {
        add(used, 1, () => [spells(i - used, i, sounds[j - 1]), ...starts(j - 1, "apart")]);
      }
      if (j < 2) continue;
      add(1, 2, () => [spells(i - 1, i, sounds[j - 2], sounds[j - 1]), ...starts(j - 2, "shared")]);
      if (i >= 2 && swapMayStart(sounds, j - 2)) {
        add(2, 2, () => [
          spells(i - 1, i, sounds[j - 2]), ...starts(j - 2, "apart"),
          spells(i - 2, i - 1, sounds[j - 1]), ...starts(j - 1, "apart"),
        ]);
      }
    }
  }
  return { end: letters.length * width + sounds.length, edges };
}

const weigh = (edge: Edge, shares: Float64Array): number =>
  edge.outcomes.reduce((weight, outcome) => weight * shares[outcome], 1);

/** One EM iteration: the expected count of each outcome under `shares`, then the shares those counts give. */
function iterate(lattices: readonly Lattice[], outcomes: readonly Outcome[], shares: Float64Array) {
  const counts = new Float64Array(outcomes.length);
  let logScore = 0;
  let unaligned = 0;
  for (const { end, edges } of lattices) {
    const weights = edges.map(edge => weigh(edge, shares));
    const forward = new Float64Array(end + 1);
    forward[0] = 1;
    for (const [e, { from, to }] of edges.entries()) forward[to] += forward[from] * weights[e];
    const total = forward[end];
    if (!(total > 0)) {
      unaligned++;
      continue;
    }
    logScore += Math.log(total);
    const backward = new Float64Array(end + 1);
    backward[end] = 1;
    for (let e = edges.length - 1; e >= 0; e--) {
      const { from, to } = edges[e];
      const onward = weights[e] * backward[to];
      if (onward === 0) continue;
      backward[from] += onward;
      const expected = forward[from] * onward / total;
      for (const outcome of edges[e].outcomes) counts[outcome] += expected;
    }
  }
  const totals = new Float64Array(outcomes.length);
  counts.forEach((count, id) => { totals[outcomes[id].choice] += count; });
  const next = counts.map((count, id) => {
    const { kind, choice } = outcomes[id];
    return totals[choice] === 0 ? UNSEEN[kind] : count / totals[choice];
  });
  return { shares: next, logScore, unaligned };
}

/** The edges of the best alignment, or null when none has any weight. */
function decode({ end, edges }: Lattice, shares: Float64Array): Edge[] | null {
  const score = new Float64Array(end + 1).fill(-Infinity);
  score[0] = 0;
  const best = new Map<number, Edge>();
  for (const edge of edges) {
    const candidate = score[edge.from] + Math.log(weigh(edge, shares));
    if (candidate > score[edge.to]) {
      score[edge.to] = candidate;
      best.set(edge.to, edge);
    }
  }
  const path: Edge[] = [];
  for (let cell = end; cell > 0;) {
    const edge = best.get(cell);
    if (!edge) return null;
    path.unshift(edge);
    cell = edge.from;
  }
  return path;
}

export type Aligner = ReturnType<typeof fitAligner>;

/** Fit the aligner on `inputs`. The same inputs in the same order give the same aligner. */
export function fitAligner(inputs: readonly Pair<AlignmentSound>[]) {
  const outcomes = new Outcomes();
  const lattices = inputs.map(({ letters, sounds }) => buildLattice(letters, sounds, outcomes));
  const trace: FitIteration[] = [];
  const run = (stage: 1 | 2, start: Float64Array) => {
    let shares = start;
    for (let iteration = 1; iteration <= ITERATIONS; iteration++) {
      const { logScore, unaligned, ...next } = iterate(lattices, outcomes.list, shares);
      shares = next.shares;
      trace.push({ stage, iteration, logScore, unaligned });
    }
    return shares;
  };
  const first = run(1, Float64Array.from(outcomes.list, ({ kind }) => kind === "letters" ? 1 : UNSEEN[kind]));
  // Letters that stage 1 never used, and a letter shared by any two sounds, start at one over the number of sounds.
  const floor = 1 / inputs.reduce((total, { sounds }) => total + sounds.length, 0);
  let fitted = run(2, first.map((share, id) => {
    const { kind } = outcomes.list[id];
    if (kind === "shared") return floor;
    if (kind === "apart") return 1 - floor;
    return share || floor;
  }));
  const shareOf = (kind: Outcome["kind"], choice: string): number | undefined => {
    const id = outcomes.find(kind, choice);
    return id === undefined ? undefined : fitted[id];
  };
  return {
    trace,
    /** How often one letter spells both of two adjacent sounds, given as `k s`. */
    sharedLetter: (sounds: string) => shareOf("shared", `span ${sounds}`),
    /** How often two adjacent letters, given as `ll`, belong to two pairs. */
    letterBoundary: (letters: string) => shareOf("cut", `gap ${letters}`),
    /** The best alignment, or null when there is none. Letters the fit never saw for a sound cannot spell it. */
    align<S extends AlignmentSound>({ letters, sounds }: Pair<S>): Pair<S>[] | null {
      const lattice = buildLattice(letters, sounds, outcomes);
      if (outcomes.list.length > fitted.length) {
        fitted = Float64Array.from(outcomes.list, ({ kind }, id) => fitted[id] ?? UNSEEN[kind]);
      }
      const width = sounds.length + 1;
      return decode(lattice, fitted)?.map(({ from, to }) => ({
        letters: letters.slice(Math.floor(from / width), Math.floor(to / width)),
        sounds: sounds.slice(from % width, to % width),
      })) ?? null;
    },
  };
}
