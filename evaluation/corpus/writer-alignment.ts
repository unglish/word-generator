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
 * The model spells sounds with letters, as a writer does:
 * P(letters | sounds) = Σ over alignments Π share(kind) × P(letters | sounds of the pair).
 * A `swap` takes share(group)² and the product of its two one-letter groups.
 *
 * Fitting runs in two stages from a fixed start, for a fixed number of
 * iterations each. Stage 1 fits `group` and `swap` pairs only, starting with
 * every pair at weight 1, so each alignment of a root starts equally likely.
 * Roots that need a `span` pair take no part in stage 1. Stage 2 adds `span`
 * pairs at a small weight and refits on every root. Fitting `span` pairs from
 * the start lets a rare sound sequence take a single letter at no cost, as
 * `p` for /s aɪ/ in psychology. The best alignment of each root is then
 * decoded; on an exact tie the first candidate in a fixed order wins.
 */

export const ALIGNMENT_VERSION = "writer-alignment-v1";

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
  /** Sum of log P(letters | sounds) over the roots that have an alignment. */
  logLikelihood: number;
  /** Roots with no alignment at this stage's pair kinds. */
  unaligned: number;
}

export interface AlignmentModel {
  limits: AlignmentLimits;
  /** Final shares of `group` and `span` pairs. */
  shares: { group: number; span: number };
  trace: FitIteration[];
  /** The best alignment, or null when none exists within the limits. */
  align(input: AlignmentInput): Segment[] | null;
}

const KINDS: readonly PairKind[] = ["group", "span", "swap"];
const GROUP = 0;
const SPAN = 1;
const SWAP = 2;

/** A swap may start at sound j: an unstressed nucleus with a coda sound of its syllable next. */
export function swapMayStart(sounds: readonly AlignmentSound[], j: number): boolean {
  const first = sounds[j];
  const second = sounds[j + 1];
  return first?.slot === "nucleus" && first.stress === "unstressed"
    && second?.slot === "coda" && second.syllable === first.syllable;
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
  /** The second one-letter group of a swap, or -1. */
  second: Int32Array;
}

function buildLattice(input: AlignmentInput, index: PairIndex, limits: AlignmentLimits): Lattice {
  const { letters, sounds } = input;
  const n = letters.length;
  const m = sounds.length;
  const edges: number[][] = [];
  const cellStart = new Int32Array((n + 1) * (m + 1) + 1);
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      cellStart[i * (m + 1) + j] = edges.length;
      if (j === 0) continue;
      for (let a = 1; a <= Math.min(limits.maxLetters, i); a++) {
        edges.push([a, 1, GROUP, index.id(letters.slice(i - a, i), sounds.slice(j - 1, j)), -1]);
      }
      if (i >= 1) {
        for (let b = 2; b <= Math.min(limits.maxSounds, j); b++) {
          edges.push([1, b, SPAN, index.id(letters[i - 1], sounds.slice(j - b, j)), -1]);
        }
      }
      if (i >= 2 && j >= 2 && swapMayStart(sounds, j - 2)) {
        edges.push([2, 2, SWAP, index.id(letters[i - 1], sounds.slice(j - 2, j - 1)), index.id(letters[i - 2], sounds.slice(j - 1, j))]);
      }
    }
  }
  cellStart[(n + 1) * (m + 1)] = edges.length;
  const column = (k: number) => Int32Array.from(edges, edge => edge[k]);
  return {
    n, m, cellStart,
    letters: column(0), sounds: column(1), kind: Int8Array.from(edges, edge => edge[2]), pair: column(3), second: column(4),
  };
}

interface Parameters {
  /** P(letters | sounds) per pair id. */
  probability: Float64Array;
  /** Share per kind: group, span, swap. A swap's share is group². */
  share: [number, number, number];
}

/** A pair the fit never saw has weight 0. */
function edgeWeight(lattice: Lattice, e: number, { probability, share }: Parameters): number {
  const kind = lattice.kind[e];
  const weight = share[kind] * (probability[lattice.pair[e]] ?? 0);
  return kind === SWAP ? weight * (probability[lattice.second[e]] ?? 0) : weight;
}

/** One EM iteration: expected counts under `parameters`, then the re-estimate. */
function iterate(lattices: readonly Lattice[], index: PairIndex, parameters: Parameters) {
  const counts = new Float64Array(index.soundKeys.length);
  const kindCounts = [0, 0];
  let logLikelihood = 0;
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
    logLikelihood += Math.log(total);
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
        counts[lattice.pair[e]] += posterior;
        if (lattice.kind[e] === SWAP) {
          counts[lattice.second[e]] += posterior;
          kindCounts[GROUP] += 2 * posterior;
        } else {
          kindCounts[lattice.kind[e]] += posterior;
        }
      }
    }
  }
  const bySound = new Map<string, number>();
  counts.forEach((count, id) => bySound.set(index.soundKeys[id], (bySound.get(index.soundKeys[id]) ?? 0) + count));
  const probability = counts.map((count, id) => count === 0 ? 0 : count / bySound.get(index.soundKeys[id])!);
  const chunks = kindCounts[GROUP] + kindCounts[SPAN];
  const group = kindCounts[GROUP] / chunks;
  return { parameters: { probability, share: [group, kindCounts[SPAN] / chunks, group * group] } as Parameters, logLikelihood, unaligned };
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

/** Fit the aligner on `inputs`. The same inputs in the same order give the same model. */
export function fitAligner(inputs: readonly AlignmentInput[], limits: AlignmentLimits = ALIGNMENT_LIMITS): AlignmentModel {
  const index = new PairIndex();
  const lattices = inputs.map(input => buildLattice(input, index, limits));
  const trace: FitIteration[] = [];
  // Stage 1: every pair at weight 1, so each alignment of a root starts equally likely. No span pairs.
  let parameters: Parameters = { probability: new Float64Array(index.soundKeys.length).fill(1), share: [1, 0, 1] };
  const run = (stage: 1 | 2, iterations: number) => {
    for (let iteration = 1; iteration <= iterations; iteration++) {
      const result = iterate(lattices, index, parameters);
      parameters = result.parameters;
      trace.push({ stage, iteration, logLikelihood: result.logLikelihood, unaligned: result.unaligned });
    }
  };
  run(1, limits.firstStageIterations);
  // Stage 2: pairs stage 1 never used, and the span share, start at one over the number of sound tokens.
  const floor = 1 / inputs.reduce((sum, input) => sum + input.sounds.length, 0);
  parameters = {
    probability: parameters.probability.map(value => value || floor),
    share: [parameters.share[GROUP], floor, parameters.share[SWAP]],
  };
  run(2, limits.secondStageIterations);
  const fitted = parameters;
  return {
    limits,
    shares: { group: fitted.share[GROUP], span: fitted.share[SPAN] },
    trace,
    align: input => decode(buildLattice(input, index, limits), fitted),
  };
}
