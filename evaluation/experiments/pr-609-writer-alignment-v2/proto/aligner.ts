/**
 * Scratch prototype aligner with switches (#604 W3 v2 comparison). Not for the branch.
 *
 * - pairSpan: the span share depends on the two sounds it would join (π per adjacent sound pair).
 * - letterGaps: each gap between two adjacent letters has a learned boundary probability β per letter pair.
 * - inventory: listed pairs start at weight 1, unlisted pairs at `inventoryFloor`, in stage 1.
 */
import { ALIGNMENT_LIMITS, swapMayStart, type AlignmentInput, type AlignmentLimits, type AlignmentSound, type Segment, type FitIteration, type PairKind } from "../../../../evaluation/corpus/writer-alignment.ts";

export interface ProtoOptions {
  pairSpan?: boolean;
  letterGaps?: boolean;
  inventory?: ReadonlySet<string>;
  inventoryFloor?: number;
}

const KINDS: readonly PairKind[] = ["group", "span", "swap"];
const GROUP = 0, SPAN = 1, SWAP = 2;

class Index {
  readonly ids = new Map<string, number>();
  readonly soundKeys: string[] = [];
  readonly letterKeys: string[] = [];
  id(letters: string, sounds: readonly AlignmentSound[]): number {
    const soundKey = sounds.map(s => s.sound).join(" ");
    const key = `${letters}\t${soundKey}`;
    let id = this.ids.get(key);
    if (id === undefined) { id = this.soundKeys.length; this.ids.set(key, id); this.soundKeys.push(soundKey); this.letterKeys.push(letters); }
    return id;
  }
}
class KeyIndex {
  readonly ids = new Map<string, number>();
  size = 0;
  id(key: string) { let id = this.ids.get(key); if (id === undefined) { id = this.size++; this.ids.set(key, id); } return id; }
}

interface Lattice {
  n: number; m: number;
  cellStart: Int32Array; letters: Int32Array; sounds: Int32Array; kind: Int8Array; pair: Int32Array; second: Int32Array;
  /** Sound-pair decision keys: the chunk start(s) of the edge, -1 when no next sound. */
  d1: Int32Array; d2: Int32Array;
  /** Letter gaps: gap g lies between letters g-1 and g, g = 1..n-1. gapKey[g]. */
  gapKey: Int32Array;
  letterStartOf: Int32Array;
  gapCounts: Int32Array; // unused placeholder
}

function build(input: AlignmentInput, index: Index, soundPairs: KeyIndex, letterPairs: KeyIndex, limits: AlignmentLimits): Lattice {
  const { letters, sounds } = input;
  const n = letters.length, m = sounds.length;
  const sp = (j: number) => j + 1 < m ? soundPairs.id(`${sounds[j].sound} ${sounds[j + 1].sound}`) : -1;
  const edges: number[][] = [];
  const cellStart = new Int32Array((n + 1) * (m + 1) + 1);
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      cellStart[i * (m + 1) + j] = edges.length;
      if (j === 0) continue;
      for (let a = 1; a <= Math.min(limits.maxLetters, i); a++) {
        edges.push([a, 1, GROUP, index.id(letters.slice(i - a, i), sounds.slice(j - 1, j)), -1, sp(j - 1), -1]);
      }
      if (i >= 1) {
        for (let b = 2; b <= Math.min(limits.maxSounds, j); b++) {
          edges.push([1, b, SPAN, index.id(letters[i - 1], sounds.slice(j - b, j)), -1, sp(j - b), -1]);
        }
      }
      if (i >= 2 && j >= 2 && swapMayStart(sounds, j - 2)) {
        edges.push([2, 2, SWAP, index.id(letters[i - 1], sounds.slice(j - 2, j - 1)), index.id(letters[i - 2], sounds.slice(j - 1, j)), sp(j - 2), sp(j - 1)]);
      }
    }
  }
  cellStart[(n + 1) * (m + 1)] = edges.length;
  const col = (k: number) => Int32Array.from(edges, e => e[k]);
  const gapKey = new Int32Array(n + 1).fill(-1);
  for (let g = 1; g < n; g++) gapKey[g] = letterPairs.id(letters[g - 1] + letters[g]);
  return { n, m, cellStart, letters: col(0), sounds: col(1), kind: Int8Array.from(edges, e => e[2]), pair: col(3), second: col(4), d1: col(5), d2: col(6), gapKey, letterStartOf: new Int32Array(0), gapCounts: new Int32Array(0) };
}

interface Params {
  probability: Float64Array;
  share: [number, number, number];
  /** π per sound pair, when pairSpan. */
  pi: Float64Array | null;
  /** β per letter pair, when letterGaps. */
  beta: Float64Array | null;
}

function weight(l: Lattice, e: number, letterEnd: number, p: Params): number {
  const kind = l.kind[e];
  let w = (p.probability[l.pair[e]] ?? 0);
  if (kind === SWAP) w *= (p.probability[l.second[e]] ?? 0);
  if (p.pi) {
    const dec = (k: number) => k < 0 ? 1 : 1 - p.pi![k];
    if (kind === SPAN) w *= p.pi[l.d1[e]];
    else if (kind === GROUP) w *= dec(l.d1[e]);
    else w *= dec(l.d1[e]) * dec(l.d2[e]);
  } else {
    w *= p.share[kind];
  }
  if (p.beta) {
    const letterStart = letterEnd - l.letters[e];
    for (let g = letterStart + 1; g < letterEnd; g++) w *= 1 - p.beta[l.gapKey[g]];
    if (letterEnd < l.n) w *= p.beta[l.gapKey[letterEnd]];
  }
  return w;
}

function weights(l: Lattice, p: Params): Float64Array {
  const width = l.m + 1;
  const out = new Float64Array(l.pair.length);
  const cells = (l.n + 1) * width;
  for (let c = 1; c < cells; c++) {
    const letterEnd = Math.floor(c / width);
    for (let e = l.cellStart[c]; e < l.cellStart[c + 1]; e++) out[e] = weight(l, e, letterEnd, p);
  }
  return out;
}

function iterate(lattices: readonly Lattice[], index: Index, soundPairs: KeyIndex, letterPairs: KeyIndex, p: Params, prior: Float64Array | null) {
  const counts = new Float64Array(index.soundKeys.length);
  const kindCounts = [0, 0];
  const piNum = new Float64Array(soundPairs.size), piDen = new Float64Array(soundPairs.size);
  const bNum = new Float64Array(letterPairs.size), bDen = new Float64Array(letterPairs.size);
  let logLikelihood = 0, unaligned = 0;
  for (const l of lattices) {
    const { n, m, cellStart } = l;
    const width = m + 1, cells = (n + 1) * width;
    const w = weights(l, p);
    const fw = new Float64Array(cells); fw[0] = 1;
    for (let c = 1; c < cells; c++) {
      let s = 0;
      for (let e = cellStart[c]; e < cellStart[c + 1]; e++) s += fw[c - l.letters[e] * width - l.sounds[e]] * w[e];
      fw[c] = s;
    }
    const total = fw[cells - 1];
    if (!(total > 0)) { unaligned++; continue; }
    logLikelihood += Math.log(total);
    const bw = new Float64Array(cells); bw[cells - 1] = 1;
    for (let c = cells - 1; c > 0; c--) {
      if (bw[c] === 0) continue;
      for (let e = cellStart[c]; e < cellStart[c + 1]; e++) bw[c - l.letters[e] * width - l.sounds[e]] += bw[c] * w[e];
    }
    for (let g = 1; g < n; g++) bDen[l.gapKey[g]] += 1;
    for (let c = 1; c < cells; c++) {
      if (bw[c] === 0) continue;
      const letterEnd = Math.floor(c / width);
      for (let e = cellStart[c]; e < cellStart[c + 1]; e++) {
        const post = fw[c - l.letters[e] * width - l.sounds[e]] * w[e] * bw[c] / total;
        if (post === 0) continue;
        counts[l.pair[e]] += post;
        const kind = l.kind[e];
        if (kind === SWAP) { counts[l.second[e]] += post; kindCounts[GROUP] += 2 * post; }
        else kindCounts[kind] += post;
        if (l.d1[e] >= 0) { piDen[l.d1[e]] += post; if (kind === SPAN) piNum[l.d1[e]] += post; }
        if (kind === SWAP && l.d2[e] >= 0) piDen[l.d2[e]] += post;
        if (letterEnd < n) bNum[l.gapKey[letterEnd]] += post;
      }
    }
  }
  if (prior) for (let id = 0; id < counts.length; id++) counts[id] += prior[id];
  const bySound = new Map<string, number>();
  counts.forEach((c, id) => bySound.set(index.soundKeys[id], (bySound.get(index.soundKeys[id]) ?? 0) + c));
  const probability = counts.map((c, id) => c === 0 ? 0 : c / bySound.get(index.soundKeys[id])!);
  const chunks = kindCounts[GROUP] + kindCounts[SPAN];
  const group = kindCounts[GROUP] / chunks;
  const pi = p.pi ? piNum.map((x, k) => piDen[k] === 0 ? 0 : x / piDen[k]) : null;
  const beta = p.beta ? bNum.map((x, k) => bDen[k] === 0 ? 0.5 : x / bDen[k]) : null;
  return { params: { probability, share: [group, kindCounts[SPAN] / chunks, group * group], pi, beta } as Params, logLikelihood, unaligned };
}

function decode(l: Lattice, p: Params): Segment[] | null {
  const { n, m, cellStart } = l;
  const width = m + 1, cells = (n + 1) * width;
  const w = weights(l, p);
  const score = new Float64Array(cells).fill(-Infinity);
  const best = new Int32Array(cells).fill(-1);
  score[0] = 0;
  for (let c = 1; c < cells; c++) {
    for (let e = cellStart[c]; e < cellStart[c + 1]; e++) {
      const cand = score[c - l.letters[e] * width - l.sounds[e]] + Math.log(w[e]);
      if (cand > score[c]) { score[c] = cand; best[c] = e; }
    }
  }
  if (best[cells - 1] < 0) return null;
  const segs: Segment[] = [];
  for (let c = cells - 1; c > 0;) {
    const e = best[c];
    const letterEnd = Math.floor(c / width), soundEnd = c % width;
    const letterStart = letterEnd - l.letters[e], soundStart = soundEnd - l.sounds[e];
    segs.push({ kind: KINDS[l.kind[e]], letterStart, letterEnd, soundStart, soundEnd });
    c = letterStart * width + soundStart;
  }
  return segs.reverse();
}

export function fitProto(inputs: readonly AlignmentInput[], options: ProtoOptions, limits: AlignmentLimits = ALIGNMENT_LIMITS) {
  const index = new Index(), soundPairs = new KeyIndex(), letterPairs = new KeyIndex();
  const lattices = inputs.map(input => build(input, index, soundPairs, letterPairs, limits));
  const trace: FitIteration[] = [];
  const start = new Float64Array(index.soundKeys.length).fill(1);
  if (options.inventory) {
    const floorWeight = options.inventoryFloor ?? 0.1;
    for (const [key, id] of index.ids) if (!options.inventory.has(key)) start[id] = floorWeight;
  }
  let p: Params = {
    probability: start, share: [1, 0, 1],
    pi: options.pairSpan ? new Float64Array(soundPairs.size).fill(0) : null,
    beta: options.letterGaps ? new Float64Array(letterPairs.size).fill(0.5) : null,
  };
  const run = (stage: 1 | 2, iterations: number) => {
    for (let iteration = 1; iteration <= iterations; iteration++) {
      const r = iterate(lattices, index, soundPairs, letterPairs, p, null);
      p = r.params;
      trace.push({ stage, iteration, logLikelihood: r.logLikelihood, unaligned: r.unaligned });
    }
  };
  run(1, limits.firstStageIterations);
  const floor = 1 / inputs.reduce((s, i) => s + i.sounds.length, 0);
  p = {
    probability: p.probability.map(v => v || floor),
    share: [p.share[GROUP], floor, p.share[SWAP]],
    pi: p.pi ? p.pi.map(() => floor) : null,
    beta: p.beta,
  };
  run(2, limits.secondStageIterations);
  const fitted = p;
  return {
    limits, shares: { group: fitted.share[GROUP], span: fitted.share[SPAN] }, trace,
    align: (input: AlignmentInput) => decode(build(input, index, soundPairs, letterPairs, limits), fitted),
  };
}
