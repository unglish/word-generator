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
 * - `group`: 1 to `maxLetters` letters spell one sound, as `igh` spells /aɪ/.
 * - `span`: one letter spells 2 to `maxSounds` sounds, as `x` spells /k s/.
 * - `swap`: two letters spell two sounds in the reverse order, as `le` spells
 *   /ə l/. The second letter spells the first sound and the first letter the
 *   second. Its probability is that of those two one-letter groups, so it wins
 *   only where the crossed reading is likelier than the straight one. It is
 *   allowed wherever an unstressed nucleus is followed by a coda sound of the
 *   same syllable, which covers CMU's syllabic consonants and some other rimes.
 *
 * The weight of an alignment is a product of three learned terms:
 *
 * - P(letters | sounds) for each pair, as a writer spells sounds. A `swap`
 *   takes the product of its two one-letter groups.
 * - The span probability of the two sounds where each pair starts: the share
 *   of chunks starting at sound a, followed by sound b, that are one letter for
 *   both. A group or swap half takes one minus it. /j u/ is mostly one letter,
 *   /u tʃ/ almost never, so `u` keeps both sounds of /j u/ in `future`.
 * - The boundary probability of every gap between two adjacent letters: the
 *   share of gaps between letters x and y that fall between two pairs. A gap
 *   inside a pair takes one minus it. `ll` and `ey` are mostly one group in
 *   other roots, so `ball` keeps `ll` and `honey` keeps `ey`.
 *
 * The boundary term counts the letters a second time, so the weight is a
 * score, not a probability; the fit re-estimates each term from expected counts
 * all the same.
 *
 * Fitting runs in two stages from a fixed start, for a fixed number of
 * iterations each. Stage 1 fits `group` and `swap` pairs only, starting with
 * every pair at weight 1 and every boundary probability at 1/2, so each
 * alignment of a root starts equally likely. Roots that need a `span` pair take
 * no part in stage 1. Stage 2 adds `span` pairs at a small weight and refits on
 * every root. Fitting `span` pairs from the start lets a rare sound sequence
 * take a single letter at no cost, as `p` for /s aɪ/ in psychology. The best
 * alignment of each root is then decoded; on an exact tie the first candidate
 * in a fixed order wins.
 */

export const ALIGNMENT_VERSION = "writer-alignment-v2";

export interface AlignmentLimits {
  /** Longest letter group for one sound. */
  maxLetters: number;
  /** Most sounds one letter may spell. */
  maxSounds: number;
  firstStageIterations: number;
  secondStageIterations: number;
}

/** `eigh`, `ough` and `augh` need 4 letters; `x` for /k s/ and `u` for /j u/ need 2 sounds. */
export const ALIGNMENT_LIMITS: Readonly<AlignmentLimits> = {
  maxLetters: 4,
  maxSounds: 2,
  firstStageIterations: 20,
  secondStageIterations: 20,
};

export type Slot = "onset" | "nucleus" | "coda";
export type StressLevel = "primary" | "secondary" | "unstressed";
export type PairKind = "group" | "span" | "swap";

export interface AlignmentSound {
  sound: string;
  syllable: number;
  slot: Slot;
  stress: StressLevel;
}

export interface AlignmentInput {
  letters: string;
  sounds: readonly AlignmentSound[];
}

/** One pair: `letters.slice(letterStart, letterEnd)` spells `sounds.slice(soundStart, soundEnd)`. */
export interface Segment {
  kind: PairKind;
  letterStart: number;
  letterEnd: number;
  soundStart: number;
  soundEnd: number;
}

export interface FitIteration {
  stage: 1 | 2;
  iteration: number;
  /** Sum of the log total weight over the roots that have an alignment. A score, not a likelihood. */
  logScore: number;
  /** Roots with no alignment at this stage's pair kinds. */
  unaligned: number;
}

export interface AlignmentModel {
  limits: AlignmentLimits;
  /** Expected shares of `group` and `span` chunks in the last iteration. */
  shares: { group: number; span: number };
  /** Fitted span probability per adjacent sound pair, keyed `a b`. */
  spanProbability: ReadonlyMap<string, number>;
  /** Fitted boundary probability per adjacent letter pair, keyed `xy`. */
  boundaryProbability: ReadonlyMap<string, number>;
  trace: FitIteration[];
  /** The best alignment, or null when none exists within the limits. */
  align(input: AlignmentInput): Segment[] | null;
}

const KINDS: readonly PairKind[] = ["group", "span", "swap"];
const GROUP = 0;
const SPAN = 1;
const SWAP = 2;
const NONE = -1;

/** A swap may start at sound j: an unstressed nucleus with a coda sound of its syllable next. */
export function swapMayStart(sounds: readonly AlignmentSound[], j: number): boolean {
  const first = sounds[j];
  const second = sounds[j + 1];
  return first?.slot === "nucleus" && first.stress === "unstressed"
    && second?.slot === "coda" && second.syllable === first.syllable;
}

/** Numbers each distinct key in the order it is first seen. */
class KeyIndex {
  readonly ids = new Map<string, number>();

  id(key: string): number {
    let id = this.ids.get(key);
    if (id === undefined) {
      id = this.ids.size;
      this.ids.set(key, id);
    }
    return id;
  }
}

class PairIndex {
  readonly ids = new Map<string, number>();
  readonly soundKeys: string[] = [];

  id(letters: string, sounds: readonly AlignmentSound[]): number {
    const soundKey = sounds.map(sound => sound.sound).join(" ");
    const key = `${letters}\t${soundKey}`;
    let id = this.ids.get(key);
    if (id === undefined) {
      id = this.soundKeys.length;
      this.ids.set(key, id);
      this.soundKeys.push(soundKey);
    }
    return id;
  }
}

interface Indexes {
  pairs: PairIndex;
  /** Adjacent sound pairs, for the span probability. */
  soundPairs: KeyIndex;
  /** Adjacent letter pairs, for the boundary probability. */
  letterPairs: KeyIndex;
}

/**
 * Every candidate pair of one root, grouped by the cell (letters used, sounds
 * used) it ends at. Cells are numbered i * (m + 1) + j. Within a cell the
 * order is fixed: `group` by letter count, then `span` by sound count, then
 * `swap`. Decoding keeps the first of equal scores in that order.
 */
interface Lattice {
  n: number;
  m: number;
  /** Edges ending at cell c are cellStart[c] .. cellStart[c + 1] - 1. */
  cellStart: Int32Array;
  letters: Int32Array;
  sounds: Int32Array;
  kind: Int8Array;
  pair: Int32Array;
  /** The second one-letter group of a swap, or NONE. */
  second: Int32Array;
  /** The sound pair at the edge's first sound, or NONE at the last sound. */
  start: Int32Array;
  /** For a swap, the sound pair at its second sound, or NONE. */
  secondStart: Int32Array;
  /** The edge's last letter. */
  letterEnd: Int32Array;
  /** gap[g] is the letter pair before letter g, for g in 1 .. n - 1. */
  gap: Int32Array;
}

function buildLattice(input: AlignmentInput, indexes: Indexes, limits: AlignmentLimits): Lattice {
  const { letters, sounds } = input;
  const n = letters.length;
  const m = sounds.length;
  const soundPair = (j: number) => j + 1 < m ? indexes.soundPairs.id(`${sounds[j].sound} ${sounds[j + 1].sound}`) : NONE;
  const pairId = (from: number, to: number, soundFrom: number, soundTo: number) =>
    indexes.pairs.id(letters.slice(from, to), sounds.slice(soundFrom, soundTo));
  const edges: number[][] = [];
  const cellStart = new Int32Array((n + 1) * (m + 1) + 1);
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      cellStart[i * (m + 1) + j] = edges.length;
      if (j === 0) continue;
      for (let a = 1; a <= Math.min(limits.maxLetters, i); a++) {
        edges.push([a, 1, GROUP, pairId(i - a, i, j - 1, j), NONE, soundPair(j - 1), NONE, i]);
      }
      if (i >= 1) {
        for (let b = 2; b <= Math.min(limits.maxSounds, j); b++) {
          edges.push([1, b, SPAN, pairId(i - 1, i, j - b, j), NONE, soundPair(j - b), NONE, i]);
        }
      }
      if (i >= 2 && j >= 2 && swapMayStart(sounds, j - 2)) {
        edges.push([2, 2, SWAP, pairId(i - 1, i, j - 2, j - 1), pairId(i - 2, i - 1, j - 1, j), soundPair(j - 2), soundPair(j - 1), i]);
      }
    }
  }
  cellStart[(n + 1) * (m + 1)] = edges.length;
  const column = (k: number) => Int32Array.from(edges, edge => edge[k]);
  const gap = new Int32Array(n).fill(NONE);
  for (let g = 1; g < n; g++) gap[g] = indexes.letterPairs.id(letters.slice(g - 1, g + 1));
  return {
    n, m, cellStart,
    letters: column(0), sounds: column(1), kind: Int8Array.from(edges, edge => edge[2]), pair: column(3), second: column(4),
    start: column(5), secondStart: column(6), letterEnd: column(7), gap,
  };
}

interface Parameters {
  /** P(letters | sounds) per pair id. */
  probability: Float64Array;
  /** Span probability per sound pair id. */
  span: Float64Array;
  /** Boundary probability per letter pair id. */
  boundary: Float64Array;
}

/** An unseen pair or sound pair has weight 0; an unseen letter pair is a boundary half the time. */
function edgeWeight(lattice: Lattice, e: number, { probability, span, boundary }: Parameters): number {
  const kind = lattice.kind[e];
  const spanAt = (soundPair: number) => soundPair === NONE ? 0 : span[soundPair] ?? 0;
  const boundaryAt = (g: number) => boundary[lattice.gap[g]] ?? 0.5;
  let weight = probability[lattice.pair[e]] ?? 0;
  if (kind === SPAN) {
    weight *= spanAt(lattice.start[e]);
  } else {
    weight *= 1 - spanAt(lattice.start[e]);
    if (kind === SWAP) weight *= (probability[lattice.second[e]] ?? 0) * (1 - spanAt(lattice.secondStart[e]));
  }
  const end = lattice.letterEnd[e];
  for (let g = end - lattice.letters[e] + 1; g < end; g++) weight *= 1 - boundaryAt(g);
  if (end < lattice.n) weight *= boundaryAt(end);
  return weight;
}

const ratio = (part: Float64Array, whole: Float64Array, empty: number) =>
  part.map((value, k) => whole[k] === 0 ? empty : value / whole[k]);

/** One EM iteration: expected counts under `parameters`, then the re-estimate. */
function iterate(lattices: readonly Lattice[], indexes: Indexes, parameters: Parameters) {
  const counts = new Float64Array(indexes.pairs.soundKeys.length);
  const kindCounts = [0, 0];
  const spans = new Float64Array(indexes.soundPairs.ids.size);
  const chunkStarts = new Float64Array(indexes.soundPairs.ids.size);
  const boundaries = new Float64Array(indexes.letterPairs.ids.size);
  const gaps = new Float64Array(indexes.letterPairs.ids.size);
  let logScore = 0;
  let unaligned = 0;
  for (const lattice of lattices) {
    const { n, m, cellStart } = lattice;
    const width = m + 1;
    const cells = (n + 1) * width;
    const weights = new Float64Array(lattice.pair.length);
    for (let e = 0; e < weights.length; e++) weights[e] = edgeWeight(lattice, e, parameters);
    const forward = new Float64Array(cells);
    forward[0] = 1;
    for (let c = 1; c < cells; c++) {
      let sum = 0;
      for (let e = cellStart[c]; e < cellStart[c + 1]; e++) {
        sum += forward[c - lattice.letters[e] * width - lattice.sounds[e]] * weights[e];
      }
      forward[c] = sum;
    }
    const total = forward[cells - 1];
    if (!(total > 0)) {
      unaligned++;
      continue;
    }
    logScore += Math.log(total);
    for (let g = 1; g < n; g++) gaps[lattice.gap[g]]++;
    const backward = new Float64Array(cells);
    backward[cells - 1] = 1;
    for (let c = cells - 1; c > 0; c--) {
      if (backward[c] === 0) continue;
      for (let e = cellStart[c]; e < cellStart[c + 1]; e++) {
        backward[c - lattice.letters[e] * width - lattice.sounds[e]] += backward[c] * weights[e];
      }
    }
    for (let c = 1; c < cells; c++) {
      if (backward[c] === 0) continue;
      for (let e = cellStart[c]; e < cellStart[c + 1]; e++) {
        const posterior = forward[c - lattice.letters[e] * width - lattice.sounds[e]] * weights[e] * backward[c] / total;
        if (posterior === 0) continue;
        const kind = lattice.kind[e];
        counts[lattice.pair[e]] += posterior;
        if (kind === SWAP) {
          counts[lattice.second[e]] += posterior;
          kindCounts[GROUP] += 2 * posterior;
          if (lattice.secondStart[e] !== NONE) chunkStarts[lattice.secondStart[e]] += posterior;
        } else {
          kindCounts[kind] += posterior;
        }
        if (lattice.start[e] !== NONE) {
          chunkStarts[lattice.start[e]] += posterior;
          if (kind === SPAN) spans[lattice.start[e]] += posterior;
        }
        if (lattice.letterEnd[e] < n) boundaries[lattice.gap[lattice.letterEnd[e]]] += posterior;
      }
    }
  }
  const bySound = new Map<string, number>();
  const { soundKeys } = indexes.pairs;
  counts.forEach((count, id) => bySound.set(soundKeys[id], (bySound.get(soundKeys[id]) ?? 0) + count));
  const probability = counts.map((count, id) => count === 0 ? 0 : count / bySound.get(soundKeys[id])!);
  const chunks = kindCounts[GROUP] + kindCounts[SPAN];
  return {
    parameters: { probability, span: ratio(spans, chunkStarts, 0), boundary: ratio(boundaries, gaps, 0.5) } as Parameters,
    shares: { group: kindCounts[GROUP] / chunks, span: kindCounts[SPAN] / chunks },
    logScore, unaligned,
  };
}

function decode(lattice: Lattice, parameters: Parameters): Segment[] | null {
  const { n, m, cellStart } = lattice;
  const width = m + 1;
  const cells = (n + 1) * width;
  const score = new Float64Array(cells).fill(-Infinity);
  const best = new Int32Array(cells).fill(-1);
  score[0] = 0;
  for (let c = 1; c < cells; c++) {
    for (let e = cellStart[c]; e < cellStart[c + 1]; e++) {
      const candidate = score[c - lattice.letters[e] * width - lattice.sounds[e]] + Math.log(edgeWeight(lattice, e, parameters));
      if (candidate > score[c]) {
        score[c] = candidate;
        best[c] = e;
      }
    }
  }
  if (best[cells - 1] < 0) return null;
  const segments: Segment[] = [];
  for (let c = cells - 1; c > 0;) {
    const e = best[c];
    const letterEnd = Math.floor(c / width);
    const soundEnd = c % width;
    const letterStart = letterEnd - lattice.letters[e];
    const soundStart = soundEnd - lattice.sounds[e];
    segments.push({ kind: KINDS[lattice.kind[e]], letterStart, letterEnd, soundStart, soundEnd });
    c = letterStart * width + soundStart;
  }
  return segments.reverse();
}

const tableOf = (index: KeyIndex, values: Float64Array) =>
  new Map([...index.ids].map(([key, id]): [string, number] => [key, values[id]]));

/** Fit the aligner on `inputs`. The same inputs in the same order give the same model. */
export function fitAligner(inputs: readonly AlignmentInput[], limits: AlignmentLimits = ALIGNMENT_LIMITS): AlignmentModel {
  const indexes: Indexes = { pairs: new PairIndex(), soundPairs: new KeyIndex(), letterPairs: new KeyIndex() };
  const lattices = inputs.map(input => buildLattice(input, indexes, limits));
  const trace: FitIteration[] = [];
  // Stage 1: every pair at weight 1 and every boundary at 1/2, so each alignment of a root starts equally likely. No span pairs.
  let parameters: Parameters = {
    probability: new Float64Array(indexes.pairs.soundKeys.length).fill(1),
    span: new Float64Array(indexes.soundPairs.ids.size),
    boundary: new Float64Array(indexes.letterPairs.ids.size).fill(0.5),
  };
  let shares = { group: 1, span: 0 };
  const run = (stage: 1 | 2, iterations: number) => {
    for (let iteration = 1; iteration <= iterations; iteration++) {
      const result = iterate(lattices, indexes, parameters);
      parameters = result.parameters;
      shares = result.shares;
      trace.push({ stage, iteration, logScore: result.logScore, unaligned: result.unaligned });
    }
  };
  run(1, limits.firstStageIterations);
  // Stage 2: pairs stage 1 never used, and every span probability, start at one over the number of sound tokens.
  const floor = 1 / inputs.reduce((sum, input) => sum + input.sounds.length, 0);
  parameters = {
    probability: parameters.probability.map(value => value || floor),
    span: parameters.span.fill(floor),
    boundary: parameters.boundary,
  };
  run(2, limits.secondStageIterations);
  const fitted = parameters;
  return {
    limits,
    shares,
    spanProbability: tableOf(indexes.soundPairs, fitted.span),
    boundaryProbability: tableOf(indexes.letterPairs, fitted.boundary),
    trace,
    align: input => decode(buildLattice(input, indexes, limits), fitted),
  };
}
