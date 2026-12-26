/**
 * The pair chain model behind the pair bigram and pair trigram writers (#604 W4).
 *
 * It reads an aligned root as a chain of pairs, each a letter group with the
 * one or two sounds it spells, between a start and an end mark. The root's
 * last sound is keyed with its syllable's stress and the end (`k+$`, see
 * `rootEndSound`), so a pair that ends a root is counted apart. The chance of
 * a pair depends on the one pair before it (order 2) or the two before it
 * (order 3), Witten-Bell smoothed level by level. Order 2 backs off to the
 * pair's share of all pairs. Order 3 backs off from two pairs to the letter
 * before the last pair and that pair, then the last pair, then the last two
 * letters written, then the last letter, then the pair's share.
 *
 * Execution uses a sparse hierarchical factorization of Witten-Bell smoothing:
 *   sum_k ((c(w_k) + T * p_lower(w_k)) / D) * a_k
 *     = (T / D) * S_lower + (1 / D) * sum_{w in seen & O_i} c(w) * a_w
 * Pairs sharing a sound key are remapped contiguously (preserving table order)
 * and dense lower levels are stored group-major so every dot product is a short
 * contiguous loop. Only the ~4.9 distinct preceding letters per position and
 * active `twoPair` overrides are tracked in the backward DP.
 */
import type { SpellingPhone } from "../base-spelling.js";
import { startFittedSpelling, type FittedDraw } from "./fitted-spelling.js";
import type { JoinOdds, JoinSite } from "./fitted-pair-joins.js";
import { ROOT_EDGE, rootEndLookups, rootEndSound, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { lastLetters, ROOT_START } from "./fitted-pair-letter-levels.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import { initialSpellingPolicy, type InitialSpelling } from "./initial-spelling.js";
import type { Writer } from "./registry.js";

interface StandaloneSpelling {
  readonly letter: string;
  readonly share: number;
}

export interface FittedPairChainConfig {
  readonly table: FittedPairBigramTable;
  readonly trigrams: FittedPairTrigramTable;
  readonly initialSpellings?: readonly InitialSpelling[];
  readonly oneLetterWords?: ReadonlyMap<string, StandaloneSpelling>;
  readonly fallback: Readonly<Record<string, string>>;
  readonly misread?: readonly MisreadPair[];
  /** One-sound spellings that a root may start with only when it also starts the word. */
  readonly wordStartOnly?: readonly { readonly letters: string; readonly sound: string }[];
  readonly joins?: JoinOdds;
}

/**
 * A pair that reads as another sound when the next pair starts
 * with one of `before`: `c` for /k/ before e, i or y, `c` for /s/ before a,
 * o or u, `au` for "ow" before `ea`.
 */
export interface MisreadPair {
  readonly letters: string;
  readonly sound: string;
  readonly before: readonly string[];
  /** Also forbid this pair before these sounds, unless that sound and one more end the root. */
  readonly beforeSounds?: readonly string[];
  /** Also forbid this pair where the next pair is one of these spellings and ends the root. */
  readonly beforeLast?: readonly string[];
  /** Also forbid this pair before these sounds where a consonant sound comes before it. */
  readonly afterConsonantBefore?: readonly string[];
  /** Also forbid this pair before every sound but these. */
  readonly exceptBeforeSounds?: readonly string[];
  /** Also forbid this pair at the end of the root (under end-keyed or plain lookups). */
  readonly atEnd?: boolean;
}

const NO_DRAW: FittedDraw = { weights: [], roll: 0 };

/** Whether a consonant sound comes before the sound at `at` in the root. */
const followsConsonant = (phones: readonly SpellingPhone[], at: number): boolean =>
  at > 0 && phones[at - 1].segment !== "nucleus";

/** Use the same spelling roll, reserving a share for the licensed word.
 * Other single letters are fragments learned from longer words. */
function standaloneDraw({ roll, weights }: FittedDraw, { letter, share }: StandaloneSpelling) {
  const longer = weights.filter(([form]) => form.length > 1);
  const mass = longer.reduce((sum, [, weight]) => sum + weight, 0);
  const choices: [string, number][] = [[letter, mass ? share : 1]];
  if (mass) for (const [form, weight] of longer) choices.push([form, weight * (1 - share) / mass]);
  let i = 0;
  for (let bound = choices[0][1]; roll >= bound && i < choices.length - 1;) bound += choices[++i][1];
  return { letters: choices[i][0], draw: { weights: choices, roll } };
}

/** Use the same spelling roll over the longer spellings alone, for a one-vowel word no rule licenses as one letter.
 * Undefined when the sound has no longer spelling. */
function longerDraw({ roll, weights }: FittedDraw) {
  const longer = weights.filter(([form]) => form.length > 1);
  const mass = longer.reduce((sum, [, weight]) => sum + weight, 0);
  if (!mass) return undefined;
  const choices = longer.map(([form, weight]): [string, number] => [form, weight / mass]);
  let i = 0;
  for (let bound = choices[0][1]; roll >= bound && i < choices.length - 1;) bound += choices[++i][1];
  return { letters: choices[i][0], draw: { weights: choices, roll } };
}

/** Every spelling is a run of the writer's letter groups, so a word that no run of this root's groups makes is ruled out. */
function spellingCheck(
  pairsByKey: ReadonlyMap<string, readonly number[]>,
  letters: readonly string[],
  oneLetterWords: ReadonlyMap<string, StandaloneSpelling> = new Map(),
): NonNullable<Writer["couldWrite"]> {
  const groups = new Map<string, { group: string; second?: string }[]>();
  const add = (group: string, first: string, second?: string) => {
    const known = groups.get(first);
    if (known) known.push({ group, second });
    else groups.set(first, [{ group, second }]);
  };
  for (const [key, pairs] of pairsByKey) {
    const [first, second] = key.split(" ").map((sound) => sound.replace(/[+-]\$$/, ""));
    for (const pair of pairs) add(letters[pair], first, second);
  }
  for (const [sound, { letter }] of oneLetterWords) add(letter, sound);
  const fits = (sounds: readonly string[], at: number, word: string, from: number): boolean => {
    if (at === sounds.length) return from === word.length;
    return !!groups.get(sounds[at])?.some(({ group, second }) => word.startsWith(group, from)
      && (second === undefined || second === sounds[at + 1])
      && fits(sounds, at + (second === undefined ? 1 : 2), word, from + group.length));
  };
  return (root, words) => {
    const sounds = root.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda].map(({ sound }) => sound));
    return words.some((word) => fits(sounds, 0, word, 0));
  };
}

interface SparseCsr {
  readonly start: Int32Array;
  readonly pair: Int32Array;
  readonly local: Uint16Array;
  readonly count: Float64Array;
  readonly alpha: Float64Array;
  readonly invDenom: Float64Array;
  readonly endCount: Float64Array;
  readonly packedGm: Uint32Array | undefined;
}

function buildGroupMajorIndex(
  numGroups: number,
  numRows: number,
  starts: Int32Array,
  pairs: Int32Array,
  pairToGroup: Int32Array,
  maxGroupLen: number,
): Uint32Array | undefined {
  if (maxGroupLen > 255 || pairs.length > 0xffffff) return undefined;
  const idx = new Uint32Array(numGroups * numRows);
  for (let r = 0; r < numRows; r++) {
    let i = starts[r];
    const e = starts[r + 1];
    while (i < e) {
      const g = pairToGroup[pairs[i]];
      const segS = i;
      while (i < e && pairToGroup[pairs[i]] === g) i++;
      idx[g * numRows + r] = ((segS << 8) | (i - segS)) >>> 0;
    }
  }
  return idx;
}

function lowerBound(arr: Int32Array, start: number, end: number, target: number): number {
  let l = start;
  let r = end;
  while (l < r) {
    const m = (l + r) >>> 1;
    if (arr[m] < target) l = m + 1;
    else r = m;
  }
  return l;
}

function sparseDot(
  csr: SparseCsr,
  row: number,
  numRows: number,
  g1: number,
  lo1: number,
  len1: number,
  g2: number,
  lo2: number,
  len2: number,
  ahead: Float64Array,
): number {
  const { packedGm, count, local } = csr;
  let dot = 0;
  if (packedGm) {
    const pk1 = packedGm[g1 * numRows + row];
    if (pk1 !== 0) {
      const st = pk1 >>> 8;
      const en = st + (pk1 & 255);
      for (let j = st; j < en; j++) dot += count[j] * ahead[local[j]];
    }
    if (len2 > 0) {
      const pk2 = packedGm[g2 * numRows + row];
      if (pk2 !== 0) {
        const st = pk2 >>> 8;
        const en = st + (pk2 & 255);
        for (let j = st; j < en; j++) dot += count[j] * ahead[len1 + local[j]];
      }
    }
    return dot;
  }
  const { start, pair } = csr;
  const rs = start[row];
  const re = start[row + 1];
  let idx = lowerBound(pair, rs, re, lo1);
  const hi1 = lo1 + len1;
  while (idx < re) {
    const w = pair[idx];
    if (w >= hi1) break;
    dot += count[idx] * ahead[w - lo1];
    idx++;
  }
  if (len2 > 0) {
    idx = lowerBound(pair, rs, re, lo2);
    const hi2 = lo2 + len2;
    while (idx < re) {
      const w = pair[idx];
      if (w >= hi2) break;
      dot += count[idx] * ahead[len1 + (w - lo2)];
      idx++;
    }
  }
  return dot;
}

function packedDot(
  packed: Uint32Array,
  count: Float64Array,
  local: Uint16Array,
  idx1: number,
  idx2: number,
  len1: number,
  len2: number,
  ahead: Float64Array,
): number {
  let dot = 0;
  const pk1 = packed[idx1];
  if (pk1 !== 0) {
    const st = pk1 >>> 8;
    const en = st + (pk1 & 255);
    for (let j = st; j < en; j++) dot += count[j] * ahead[local[j]];
  }
  if (len2 > 0) {
    const pk2 = packed[idx2];
    if (pk2 !== 0) {
      const st = pk2 >>> 8;
      const en = st + (pk2 & 255);
      for (let j = st; j < en; j++) dot += count[j] * ahead[len1 + local[j]];
    }
  }
  return dot;
}

/**
 * Each row's `[pair, count, …]` in new pair order. List `k` counts for row
 * `rowOf(k)`; a pair that several lists give the same row adds up.
 */
function gatherRows(
  numRows: number, lists: readonly (readonly number[])[], rowOf: (list: number) => number, oldToNew: Int32Array,
): number[][] {
  // Sort by pair once for all rows: filling them one pair at a time leaves each row sorted, with repeats together.
  const byPair = Array.from(oldToNew, (): number[] => []);
  for (let list = 0; list < lists.length; list++) {
    const row = rowOf(list);
    const flat = lists[list];
    for (let k = 0; k < flat.length; k += 2) byPair[oldToNew[flat[k]]].push(row, flat[k + 1]);
  }
  const rows = Array.from({ length: numRows }, (): number[] => []);
  byPair.forEach((entries, p) => {
    for (let k = 0; k < entries.length; k += 2) {
      const row = rows[entries[k]];
      if (row[row.length - 2] === p) row[row.length - 1] += entries[k + 1];
      else row.push(p, entries[k + 1]);
    }
  });
  return rows;
}

/** Witten-Bell in `[pair, count, …]` rows: smooth row `row` over the `lower` row that starts at `from`. */
function smoothRow(
  dense: Float64Array, row: number, counts: readonly number[], lower: Float64Array, from: number, stride: number,
): void {
  let total = 0;
  for (let k = 1; k < counts.length; k += 2) total += counts[k];
  const types = counts.length / 2;
  const denom = total + types;
  const alpha = types ? types / denom : 1;
  const base = row * stride;
  for (let w = 0; w < stride; w++) dense[base + w] = alpha * lower[from + w];
  for (let k = 0; k < counts.length; k += 2) dense[base + counts[k]] += counts[k + 1] / denom;
}

function buildSparseCsr(
  numRows: number,
  rows: readonly (readonly number[])[],
  pairToGroup: Int32Array,
  groupLoArr: Int32Array,
  numGroups: number,
  maxGroupLen: number,
): SparseCsr {
  let totalEntries = 0;
  for (let r = 0; r < numRows; r++) totalEntries += rows[r].length / 2;
  const start = new Int32Array(numRows + 1);
  const alpha = new Float64Array(numRows);
  const invDenom = new Float64Array(numRows);
  const endCount = new Float64Array(numRows);
  const pair = new Int32Array(totalEntries);
  const local = new Uint16Array(totalEntries);
  const count = new Float64Array(totalEntries);
  let cursor = 0;
  for (let r = 0; r < numRows; r++) {
    start[r] = cursor;
    const row = rows[r];
    if (row.length > 0) {
      let total = 0;
      for (let i = 0; i < row.length; i += 2) {
        const nw = row[i];
        const c = row[i + 1];
        pair[cursor] = nw;
        local[cursor] = nw - groupLoArr[pairToGroup[nw]];
        count[cursor] = c;
        if (nw === ROOT_EDGE) endCount[r] = c;
        total += c;
        cursor++;
      }
      const types = row.length / 2;
      const denom = total + types;
      alpha[r] = types / denom;
      invDenom[r] = 1 / denom;
    }
    start[r + 1] = cursor;
  }
  return {
    start,
    pair,
    local,
    count,
    alpha,
    invDenom,
    endCount,
    packedGm: buildGroupMajorIndex(numGroups, numRows, start, pair, pairToGroup, maxGroupLen),
  };
}

function toGroupMajor(
  src: Float64Array,
  numRows: number,
  stride: number,
  numGroups: number,
  groupLoArr: Int32Array,
  groupLenArr: Int32Array,
): { offsets: Int32Array; data: Float64Array } {
  const offsets = new Int32Array(numGroups + 1);
  for (let g = 0; g < numGroups; g++) offsets[g + 1] = offsets[g] + numRows * groupLenArr[g];
  const data = new Float64Array(offsets[numGroups]);
  for (let g = 0; g < numGroups; g++) {
    const lo = groupLoArr[g];
    const len = groupLenArr[g];
    const gOff = offsets[g];
    for (let r = 0; r < numRows; r++) {
      const dst = gOff + r * len;
      const srcBase = r * stride + lo;
      for (let k = 0; k < len; k++) data[dst + k] = src[srcBase + k];
    }
  }
  return { offsets, data };
}

function sparseLookup(
  csr: SparseCsr,
  row: number,
  numRows: number,
  nextG: number,
  nextPair: number,
  nextLocal: number,
): number {
  const { packedGm, count, local } = csr;
  if (packedGm) {
    const pk = packedGm[nextG * numRows + row];
    if (pk === 0) return 0;
    const st = pk >>> 8;
    const en = st + (pk & 255);
    for (let j = st; j < en; j++) {
      if (local[j] === nextLocal) return count[j];
    }
    return 0;
  }
  const rs = csr.start[row];
  const re = csr.start[row + 1];
  const idx = lowerBound(csr.pair, rs, re, nextPair);
  return idx < re && csr.pair[idx] === nextPair ? count[idx] : 0;
}

interface WriterScratch {
  slotStart: Int32Array;
  slotPair: Int32Array;
  slotFrom: Int32Array;
  posLetters: Int32Array;
  posLetterCount: Int32Array;
  letterSeen: Uint8Array;
  finishByLetter: Float64Array;
  slotL5Start: Int32Array;
  slotL5End: Int32Array;
  slotL5Id: Int32Array;
  slotL5Finish: Float64Array;
  ahead: Float64Array;
  weights: Float64Array;
  phoneIds: Int32Array;
  g1Arr: Int32Array;
  g2Arr: Int32Array;
  pairsOut: Int32Array;
  rolls: Float64Array;
  joinAt: (JoinSite | undefined)[];
  origSingles0: number[];
}

function createScratch(ctxStride: number): WriterScratch {
  const maxN = 64;
  const maxSlots = 512;
  const maxL5 = 512;
  const maxWidest = 128;
  return {
    slotStart: new Int32Array(maxN + 2),
    slotPair: new Int32Array(maxSlots),
    slotFrom: new Int32Array(maxSlots),
    posLetters: new Int32Array((maxN + 1) * ctxStride),
    posLetterCount: new Int32Array(maxN + 1),
    letterSeen: new Uint8Array(ctxStride),
    finishByLetter: new Float64Array(maxSlots * ctxStride),
    slotL5Start: new Int32Array(maxSlots),
    slotL5End: new Int32Array(maxSlots),
    slotL5Id: new Int32Array(maxL5),
    slotL5Finish: new Float64Array(maxL5),
    ahead: new Float64Array(maxWidest),
    weights: new Float64Array(maxWidest),
    phoneIds: new Int32Array(maxN),
    g1Arr: new Int32Array(maxN),
    g2Arr: new Int32Array(maxN),
    pairsOut: new Int32Array(maxN),
    rolls: new Float64Array(maxN),
    joinAt: new Array<JoinSite | undefined>(maxN),
    origSingles0: [],
  };
}

function ensurePhoneCapacity(sc: WriterScratch, n: number, ctxStride: number): void {
  if (n + 2 <= sc.slotStart.length) return;
  const cap = Math.max(n + 8, sc.slotStart.length * 2);
  sc.slotStart = new Int32Array(cap + 2);
  sc.posLetters = new Int32Array((cap + 1) * ctxStride);
  sc.posLetterCount = new Int32Array(cap + 1);
  sc.phoneIds = new Int32Array(cap);
  sc.g1Arr = new Int32Array(cap);
  sc.g2Arr = new Int32Array(cap);
  sc.pairsOut = new Int32Array(cap);
  sc.rolls = new Float64Array(cap);
  sc.joinAt = new Array<JoinSite | undefined>(cap);
}

function ensureSlotCapacity(sc: WriterScratch, needed: number, ctxStride: number): void {
  if (needed <= sc.slotPair.length) return;
  const cap = Math.max(needed + 64, sc.slotPair.length * 2);
  const nextPair = new Int32Array(cap);
  nextPair.set(sc.slotPair);
  sc.slotPair = nextPair;
  const nextFrom = new Int32Array(cap);
  nextFrom.set(sc.slotFrom);
  sc.slotFrom = nextFrom;
  const nextL5Start = new Int32Array(cap);
  nextL5Start.set(sc.slotL5Start);
  sc.slotL5Start = nextL5Start;
  const nextL5End = new Int32Array(cap);
  nextL5End.set(sc.slotL5End);
  sc.slotL5End = nextL5End;
  sc.finishByLetter = new Float64Array(cap * ctxStride);
}

function ensureL5Capacity(sc: WriterScratch, needed: number): void {
  if (needed <= sc.slotL5Id.length) return;
  const cap = Math.max(needed + 128, sc.slotL5Id.length * 2);
  const nextId = new Int32Array(cap);
  nextId.set(sc.slotL5Id);
  sc.slotL5Id = nextId;
  const nextFinish = new Float64Array(cap);
  nextFinish.set(sc.slotL5Finish);
  sc.slotL5Finish = nextFinish;
}

function ensureWidestCapacity(sc: WriterScratch, needed: number): void {
  if (needed <= sc.ahead.length) return;
  const cap = Math.max(needed, sc.ahead.length * 2);
  sc.ahead = new Float64Array(cap);
  sc.weights = new Float64Array(cap);
}

/**
 * Build a pair chain writer using sparse hierarchical Witten-Bell factorization
 * over contiguous sound-grouped pair IDs.
 */
export function createFittedPairChainWriter(id: string, config: FittedPairChainConfig): Writer {
  const { table, trigrams, fallback, misread = [], wordStartOnly = [], joins, initialSpellings } = config;
  const initial = initialSpellings && initialSpellingPolicy(table, trigrams, initialSpellings);

  const rawLetters: string[] = [];
  const rawWidths: number[] = [];
  const rawByKey = new Map<string, number[]>();
  for (let index = 0; index < table.pairs.length; index++) {
    const [group, ...sounds] = table.pairs[index].split(" ");
    rawLetters.push(group);
    rawWidths.push(sounds.length);
    if (index === ROOT_EDGE) continue;
    const key = sounds.join(" ");
    let list = rawByKey.get(key);
    if (!list) rawByKey.set(key, (list = []));
    list.push(index);
  }
  const tableKeys = [...rawByKey.keys()];
  const fallbackSounds = Object.entries(fallback).filter(([sound]) => !rawByKey.has(sound));
  for (const [sound, group] of fallbackSounds) {
    const index = rawLetters.length;
    rawLetters.push(group);
    rawWidths.push(1);
    rawByKey.set(sound, [index]);
  }
  const stride = rawLetters.length;

  // Remap pair IDs so every sound key's spellings sit contiguously in exact original order.
  const oldToNew = new Int32Array(stride);
  const newToOld = new Int32Array(stride);
  const keyRangeStart = new Map<string, number>();
  const keyRangeLen = new Map<string, number>();
  let nextNewId = 1;
  for (const [key, oldList] of rawByKey) {
    keyRangeStart.set(key, nextNewId);
    keyRangeLen.set(key, oldList.length);
    for (let i = 0; i < oldList.length; i++) {
      const oldId = oldList[i];
      oldToNew[oldId] = nextNewId;
      newToOld[nextNewId] = oldId;
      nextNewId++;
    }
  }

  const letters = new Array<string>(stride);
  const widths = new Uint8Array(stride);
  const pairLen = new Uint8Array(stride);
  for (let p = 0; p < stride; p++) {
    const oldP = newToOld[p];
    letters[p] = rawLetters[oldP];
    widths[p] = rawWidths[oldP];
    pairLen[p] = rawLetters[oldP].length;
  }

  // Register contiguous pair ranges as sound groups (group 0 = ROOT_EDGE).
  const pairToGroup = new Int32Array(stride);
  const groupLo: number[] = [0];
  const groupLen: number[] = [1];
  const seenRange = new Map<string, number>([["0:1", 0]]);
  let maxGroupLen = 1;
  const registerRange = (lo: number, len: number): number => {
    if (len === 0) return 0;
    const key = `${lo}:${len}`;
    const existing = seenRange.get(key);
    if (existing !== undefined) return existing;
    const g = groupLo.length;
    seenRange.set(key, g);
    groupLo.push(lo);
    groupLen.push(len);
    if (len > maxGroupLen) maxGroupLen = len;
    for (let w = lo; w < lo + len; w++) pairToGroup[w] = g;
    return g;
  };

  const plainSoundToId = new Map<string, number>();
  const allPlainSounds: string[] = [];
  const registerPlain = (sound: string): void => {
    if (plainSoundToId.has(sound)) return;
    plainSoundToId.set(sound, allPlainSounds.length);
    allPlainSounds.push(sound);
  };
  for (let i = 0; i < tableKeys.length; i++) {
    const key = tableKeys[i];
    if (key.includes(" ")) continue;
    const stripped = key.replace(/[+-]\$$/, "");
    registerPlain(stripped);
    if (stripped !== key) registerPlain(key);
  }
  for (let i = 0; i < fallbackSounds.length; i++) {
    registerPlain(fallbackSounds[i][0]);
  }
  const numPlain = allPlainSounds.length;
  const plainG = new Int32Array(numPlain).fill(-1);
  const endSG = new Int32Array(numPlain).fill(-1);
  const endUG = new Int32Array(numPlain).fill(-1);
  for (let pid = 0; pid < numPlain; pid++) {
    const sound = allPlainSounds[pid];
    const pStart = keyRangeStart.get(sound);
    if (pStart !== undefined) plainG[pid] = registerRange(pStart, keyRangeLen.get(sound)!);
    for (const ek of rootEndLookups(sound, true)) {
      const s = keyRangeStart.get(ek);
      if (s !== undefined) {
        endSG[pid] = registerRange(s, keyRangeLen.get(ek)!);
        break;
      }
    }
    for (const ek of rootEndLookups(sound, false)) {
      const s = keyRangeStart.get(ek);
      if (s !== undefined) {
        endUG[pid] = registerRange(s, keyRangeLen.get(ek)!);
        break;
      }
    }
  }
  const doubleG = new Int32Array(numPlain * numPlain * 3);
  for (let a = 0; a < numPlain; a++) {
    const sa = allPlainSounds[a];
    for (let b = 0; b < numPlain; b++) {
      const sb = allPlainSounds[b];
      const base = (a * numPlain + b) * 3;
      const k0 = `${sa} ${sb}`;
      const s0 = keyRangeStart.get(k0);
      if (s0 !== undefined) doubleG[base] = registerRange(s0, keyRangeLen.get(k0)!);
      const k1 = `${sa} ${rootEndSound(sb, true)}`;
      const s1 = keyRangeStart.get(k1);
      if (s1 !== undefined) doubleG[base + 1] = registerRange(s1, keyRangeLen.get(k1)!);
      const k2 = `${sa} ${rootEndSound(sb, false)}`;
      const s2 = keyRangeStart.get(k2);
      if (s2 !== undefined) doubleG[base + 2] = registerRange(s2, keyRangeLen.get(k2)!);
    }
  }

  const numGroups = groupLo.length;
  const groupLoArr = Int32Array.from(groupLo);
  const groupLenArr = Int32Array.from(groupLen);

  // Unigram shares in new pair IDs.
  const unigram = new Float64Array(stride);
  for (let oldP = 0; oldP < table.follows.length; oldP++) {
    const flat = table.follows[oldP];
    for (let k = 0; k < flat.length; k += 2) unigram[oldToNew[flat[k]]] += flat[k + 1];
  }
  let tokens = 0;
  for (let p = 0; p < stride; p++) tokens += unigram[p];
  const unigramShare = new Float64Array(stride);
  for (let p = 0; p < stride; p++) {
    unigramShare[p] = newToOld[p] >= table.pairs.length ? 1 / tokens : unigram[p] / tokens;
  }

  // Misread matrices in new pair IDs.
  const misreadAtEnd = new Uint8Array(stride);
  /** Each pair's letters, marked `$` where they end the root. */
  const spellings = letters.map((group, p) => (table.pairs[newToOld[p]]?.endsWith("$") ? `${group}$` : group));
  const spellingNumbers = new Map([...new Set(spellings)].map((spelling, num) => [spelling, num]));
  const spellingOf = Int32Array.from(spellings, (spelling) => spellingNumbers.get(spelling)!);
  const numSpellings = spellingNumbers.size;
  /** The numbers of the spellings that start with `start`, looked for once: many rules name the same few starts. */
  const startingWith = new Map<string, readonly number[]>();
  const spellingsFrom = (start: string): readonly number[] => {
    let found = startingWith.get(start);
    if (!found) startingWith.set(start, found = [...spellingNumbers].filter(([next]) => next.startsWith(start)).map(([, num]) => num));
    return found;
  };
  const misreadMatrix = new Uint8Array(stride * numSpellings);
  const hasMisread = new Uint8Array(stride);
  /** The sounds, by plain sound ID, that each pair misreads before. */
  const misreadBeforeSounds = new Array<ReadonlySet<number> | undefined>(stride).fill(undefined);
  /** The sounds, by plain sound ID, that each pair misreads before when it follows a consonant. */
  const misreadAfterConsonant = new Array<ReadonlySet<number> | undefined>(stride).fill(undefined);
  /** The only sounds, by plain sound ID, that each pair reads right before. */
  const readsOnlyBefore = new Array<ReadonlySet<number> | undefined>(stride).fill(undefined);
  const soundIds = (sounds: readonly string[]) => new Set(sounds.flatMap((next) => plainSoundToId.get(next) ?? []));
  /** The pairs that spell a sound with these letters, at the end of a root and elsewhere. */
  const pairsSpelling = (sound: string, group: string) => rootEndLookups(sound, true)
    .map((key) => table.pairs.indexOf(`${group} ${key}`)).filter((oldP) => oldP > ROOT_EDGE).map((oldP) => oldToNew[oldP]);
  for (const { letters: group, sound, before, beforeSounds, beforeLast = [], afterConsonantBefore, exceptBeforeSounds, atEnd } of misread) {
    const oldIdx = table.pairs.indexOf(`${group} ${sound}`);
    if (oldIdx > ROOT_EDGE) {
      const idx = oldToNew[oldIdx];
      hasMisread[idx] = 1;
      if (beforeSounds) misreadBeforeSounds[idx] = soundIds(beforeSounds);
      if (afterConsonantBefore) misreadAfterConsonant[idx] = soundIds(afterConsonantBefore);
      if (exceptBeforeSounds) readsOnlyBefore[idx] = soundIds(exceptBeforeSounds);
      const lasts = beforeLast.flatMap((last) => spellingNumbers.get(`${last}$`) ?? []);
      for (const num of [...before.flatMap(spellingsFrom), ...lasts]) misreadMatrix[idx * numSpellings + num] = 1;
    }
    if (atEnd) for (const pair of pairsSpelling(sound, group)) misreadAtEnd[pair] = 1;
  }

  const startsWordOnly = new Set(wordStartOnly.flatMap(({ letters: group, sound }) => pairsSpelling(sound, group)));

  const rawLettersOf = (oldP: number) => rawLetters[oldP];
  const lastLetterStr = letters.map((_, p) => (p === ROOT_EDGE ? ROOT_START : letters[p].slice(-1)));
  const lastLetterToId = new Map<string, number>();
  for (const letter of lastLetterStr) {
    if (!lastLetterToId.has(letter)) lastLetterToId.set(letter, lastLetterToId.size + 1);
  }
  const numLastLetters = lastLetterToId.size;
  const finalLetter = Int32Array.from(lastLetterStr, (letter) => lastLetterToId.get(letter)!);
  const idToLastLetter = new Array<string>(numLastLetters + 1).fill("");
  for (const [letter, letterId] of lastLetterToId) idToLastLetter[letterId] = letter;
  const ctxStride = numLastLetters + 1;

  // Number the letter histories `deriveLetterLevels` keys by string. Step 0 is a root's first, after `^` alone;
  // step `k + 1` follows the two pairs of history `k`.
  const { histories } = trigrams;
  const steps = [table.follows[ROOT_EDGE], ...trigrams.follows];
  const stepLast = steps.map((_, step) => (step ? histories[2 * step - 1] : ROOT_EDGE));
  const l2KeyToId = new Map<string, number>();
  const stepL2 = stepLast.map((last, step) => {
    const key = lastLetters(step ? histories[2 * step - 2] : undefined, last, 2, rawLettersOf);
    if (!l2KeyToId.has(key)) l2KeyToId.set(key, l2KeyToId.size + 1);
    return l2KeyToId.get(key)!;
  });

  // Dense L1 (lastLetter) and L2 (lastTwoLetters) over all pairs.
  const p1 = new Float64Array(ctxStride * stride);
  const l1Rows = gatherRows(ctxStride, steps, (step) => finalLetter[oldToNew[stepLast[step]]], oldToNew);
  for (let lid = 1; lid <= numLastLetters; lid++) smoothRow(p1, lid, l1Rows[lid], unigramShare, 0, stride);
  const numL2 = l2KeyToId.size + 1;
  const p2 = new Float64Array(numL2 * stride);
  const l2Rows = gatherRows(numL2, steps, (step) => stepL2[step], oldToNew);
  for (const [key, l2Id] of l2KeyToId) smoothRow(p2, l2Id, l2Rows[l2Id], p1, lastLetterToId.get(key.slice(-1))! * stride, stride);

  const ctxL2 = new Int32Array(ctxStride * stride);
  for (let p = 0; p < stride; p++) {
    const own = p === ROOT_EDGE ? "^" : letters[p];
    ctxL2[p] = l2KeyToId.get(own.slice(-2)) ?? 0;
    for (let prevL = 1; prevL <= numLastLetters; prevL++) {
      ctxL2[prevL * stride + p] = l2KeyToId.get((idToLastLetter[prevL] + letters[p]).slice(-2)) ?? 0;
    }
  }

  // L3 (afterPair) CSR sorted by new pair ID.
  const l3Rows = gatherRows(stride, table.follows, (oldP) => oldToNew[oldP], oldToNew);
  const l3Has = Uint8Array.from(newToOld, (oldP) => (oldP < table.follows.length ? 1 : 0));
  const l3Csr = buildSparseCsr(stride, l3Rows, pairToGroup, groupLoArr, numGroups, maxGroupLen);
  const { start: l3Start, pair: l3Pair, local: l3Local, count: l3Count, alpha: l3Alpha, invDenom: l3InvDenom, endCount: l3EndCount } = l3Csr;

  // For ROOT_EDGE and every pair of length >= 2, L0+L1+L2+L3 does not depend on the previous pair.
  const fixedP3Row = new Int32Array(stride).fill(-1);
  let numFixedP3 = 0;
  for (let p = 0; p < stride; p++) {
    if (p === ROOT_EDGE || pairLen[p] >= 2) fixedP3Row[p] = numFixedP3++;
  }
  const p3Fixed = new Float64Array(numFixedP3 * stride);
  for (let p = 0; p < stride; p++) {
    const row = fixedP3Row[p];
    if (row < 0) continue;
    const dst = row * stride;
    const l2Id = ctxL2[p];
    const srcArr = l2Id > 0 ? p2 : p1;
    const srcBase = (l2Id > 0 ? l2Id : finalLetter[p]) * stride;
    if (!l3Has[p]) {
      p3Fixed.set(srcArr.subarray(srcBase, srcBase + stride), dst);
    } else {
      const alpha = l3Alpha[p];
      const invD = l3InvDenom[p];
      for (let w = 0; w < stride; w++) p3Fixed[dst + w] = alpha * srcArr[srcBase + w];
      for (let idx = l3Start[p]; idx < l3Start[p + 1]; idx++) {
        p3Fixed[dst + l3Pair[idx]] += l3Count[idx] * invD;
      }
    }
  }

  // Group-major layouts for dense L1, L2, and fixed L3 tables.
  const { offsets: p3GOff, data: p3GM } = toGroupMajor(p3Fixed, numFixedP3, stride, numGroups, groupLoArr, groupLenArr);
  const { offsets: p2GOff, data: p2GM } = toGroupMajor(p2, numL2, stride, numGroups, groupLoArr, groupLenArr);
  const { offsets: p1GOff, data: p1GM } = toGroupMajor(p1, ctxStride, stride, numGroups, groupLoArr, groupLenArr);

  // L4 (letterAndPair) CSR sorted by new pair ID.
  const ctxL4 = new Int32Array(ctxStride * stride);
  const historyCtx = trigrams.follows.map((_, k) => finalLetter[oldToNew[histories[2 * k]]] * stride + oldToNew[histories[2 * k + 1]]);
  for (const ctx of historyCtx) ctxL4[ctx] = 1;
  let numL4 = 1;
  for (let ctx = 0; ctx < ctxL4.length; ctx++) if (ctxL4[ctx]) ctxL4[ctx] = numL4++;
  const l4Rows = gatherRows(numL4, trigrams.follows, (k) => ctxL4[historyCtx[k]], oldToNew);
  const l4Csr = buildSparseCsr(numL4, l4Rows, pairToGroup, groupLoArr, numGroups, maxGroupLen);
  const { local: l4Local, count: l4Count, alpha: l4Alpha, invDenom: l4InvDenom, endCount: l4EndCount } = l4Csr;

  // Precomputed end chance for every (prevL, pair) context.
  const ctxEndChance = new Float64Array(ctxStride * stride);
  for (let p = 0; p < stride; p++) {
    for (let prevL = 0; prevL <= numLastLetters; prevL++) {
      const ctx = prevL * stride + p;
      let ch: number;
      const fixedRow = fixedP3Row[p];
      if (fixedRow >= 0) {
        ch = p3Fixed[fixedRow * stride];
      } else {
        const l2Id = ctxL2[ctx];
        ch = l2Id > 0 ? p2[l2Id * stride] : p1[finalLetter[p] * stride];
        if (l3Has[p]) ch = l3Alpha[p] * ch + l3EndCount[p] * l3InvDenom[p];
      }
      const l4Id = ctxL4[ctx];
      if (l4Id > 0) ch = l4Alpha[l4Id] * ch + l4EndCount[l4Id] * l4InvDenom[l4Id];
      ctxEndChance[ctx] = ch;
    }
  }

  // L5 (twoPair) CSR sorted by new pair ID plus dense lookup matrices.
  const numL5 = trigrams.follows.length + 1;
  const pairToL5 = numL5 <= 0xffff ? new Uint16Array(stride * stride) : new Int32Array(stride * stride);
  const pairToL5T = numL5 <= 0xffff ? new Uint16Array(stride * stride) : new Int32Array(stride * stride);
  const l5BeforeFl = new Int32Array(numL5);
  for (let k = 0; k < trigrams.follows.length; k++) {
    const l5Id = k + 1;
    const nb = oldToNew[trigrams.histories[2 * k]];
    const nl = oldToNew[trigrams.histories[2 * k + 1]];
    pairToL5[nb * stride + nl] = l5Id;
    pairToL5T[nl * stride + nb] = l5Id;
    l5BeforeFl[l5Id] = finalLetter[nb];
  }
  const l5Rows = gatherRows(numL5, trigrams.follows, (k) => k + 1, oldToNew);
  const l5Csr = buildSparseCsr(numL5, l5Rows, pairToGroup, groupLoArr, numGroups, maxGroupLen);
  const { local: l5Local, count: l5Count, alpha: l5Alpha, invDenom: l5InvDenom, endCount: l5EndCount } = l5Csr;

  const l3Packed = l3Csr.packedGm;
  const l4Packed = l4Csr.packedGm;
  const l5Packed = l5Csr.packedGm;

  const probExact = (before: number, last: number, next: number, nextG: number, nextLocal: number): number => {
    const prevL = before < 0 ? 0 : finalLetter[before];
    const ctx = prevL * stride + last;
    let ch: number;
    const fixedRow = fixedP3Row[last];
    if (fixedRow >= 0) {
      ch = p3GM[p3GOff[nextG] + fixedRow * groupLenArr[nextG] + nextLocal];
    } else {
      const l2Id = ctxL2[ctx];
      const gLen = groupLenArr[nextG];
      ch = l2Id > 0
        ? p2GM[p2GOff[nextG] + l2Id * gLen + nextLocal]
        : p1GM[p1GOff[nextG] + finalLetter[last] * gLen + nextLocal];
      if (l3Has[last]) {
        const c3 = sparseLookup(l3Csr, last, stride, nextG, next, nextLocal);
        ch = l3Alpha[last] * ch + c3 * l3InvDenom[last];
      }
    }
    const l4Id = ctxL4[ctx];
    if (l4Id > 0) {
      const c4 = sparseLookup(l4Csr, l4Id, numL4, nextG, next, nextLocal);
      ch = l4Alpha[l4Id] * ch + c4 * l4InvDenom[l4Id];
    }
    if (before >= 0) {
      const l5Id = pairToL5[before * stride + last];
      if (l5Id > 0) {
        const c5 = sparseLookup(l5Csr, l5Id, numL5, nextG, next, nextLocal);
        ch = l5Alpha[l5Id] * ch + c5 * l5InvDenom[l5Id];
      }
    }
    return ch;
  };

  const sharedScratch = createScratch(ctxStride);
  let scratchInUse = false;

  const missingSound = (sound: string): never => {
    throw new Error(`Writer "${id}" has no spelling for /${sound}/.`);
  };
  const noValidSpelling = (phones: readonly SpellingPhone[], rules: string): never => {
    const ipa = phones.map((phone) => phone.soundAtSpelling).join(" ");
    throw new Error(`Writer "${id}" has no valid spelling for /${ipa}/ under its ${rules} rules.`);
  };

  const computeFinish = (sc: WriterScratch, phones: readonly SpellingPhone[], enforceEnd: boolean): void => {
    const n = phones.length;
    const {
      slotStart, slotPair, slotFrom, posLetters, posLetterCount, finishByLetter,
      slotL5Start, slotL5End, slotL5Id, slotL5Finish, ahead, g1Arr, g2Arr, phoneIds,
    } = sc;
    const forbid = (s: number): void => {
      const from = slotFrom[s];
      const fBase = s * ctxStride;
      if (from < 0) {
        finishByLetter[fBase] = 0;
      } else {
        const lBase = from * ctxStride;
        for (let li = 0; li < posLetterCount[from]; li++) finishByLetter[fBase + posLetters[lBase + li]] = 0;
      }
      for (let j = slotL5Start[s], e = slotL5End[s]; j < e; j++) slotL5Finish[j] = 0;
    };
    for (let s = slotStart[n]; s < slotStart[n + 1]; s++) {
      const p = slotPair[s];
      const blocked = enforceEnd && misreadAtEnd[p] === 1;
      const from = slotFrom[s];
      const fBase = s * ctxStride;
      if (blocked) {
        forbid(s);
      } else {
        if (from < 0) {
          finishByLetter[fBase] = ctxEndChance[p];
        } else {
          const lc = posLetterCount[from];
          const lBase = from * ctxStride;
          for (let li = 0; li < lc; li++) {
            const pl = posLetters[lBase + li];
            finishByLetter[fBase + pl] = ctxEndChance[pl * stride + p];
          }
        }
        for (let j = slotL5Start[s], e = slotL5End[s]; j < e; j++) {
          const l5Id = slotL5Id[j];
          slotL5Finish[j] = l5Alpha[l5Id] * finishByLetter[fBase + l5BeforeFl[l5Id]] + l5EndCount[l5Id] * l5InvDenom[l5Id];
        }
      }
    }

    for (let i = n - 1; i >= 0; i--) {
      const g1 = g1Arr[i];
      const lo1 = groupLoArr[g1];
      const len1 = groupLenArr[g1];
      const g2 = g2Arr[i];
      const lo2 = groupLoArr[g2];
      const len2 = g2 > 0 ? groupLenArr[g2] : 0;
      const nextSlotBase1 = slotStart[i + 1];
      const nextSlotBase2 = len2 > 0 ? slotStart[i + 2] + groupLenArr[g1Arr[i + 1]] : 0;
      const p3G1 = p3GOff[g1];
      const p2G1 = p2GOff[g1];
      const p1G1 = p1GOff[g1];
      const p3G2 = p3GOff[g2];
      const p2G2 = p2GOff[g2];
      const p1G2 = p1GOff[g2];
      const l3G1 = g1 * stride;
      const l3G2 = g2 * stride;
      const l4G1 = g1 * numL4;
      const l4G2 = g2 * numL4;
      const l5G1 = g1 * numL5;
      const l5G2 = g2 * numL5;

      for (let s = slotStart[i]; s < slotStart[i + 1]; s++) {
        const p = slotPair[s];
        if ((n - i > 2 && misreadBeforeSounds[p]?.has(phoneIds[i]))
          || (misreadAfterConsonant[p]?.has(phoneIds[i]) && followsConsonant(phones, i - pairLen[p]))
          || readsOnlyBefore[p]?.has(phoneIds[i]) === false) {
          forbid(s);
          continue;
        }
        const pFl = finalLetter[p];
        const pL5Row = p * stride;
        const checkMr = hasMisread[p] === 1;
        const pMrBase = p * numSpellings;
        for (let k = 0; k < len1; k++) {
          const nextP = lo1 + k;
          if (checkMr && misreadMatrix[pMrBase + spellingOf[nextP]] === 1) {
            ahead[k] = 0;
            continue;
          }
          const nextS = nextSlotBase1 + k;
          const l5Id = pairToL5[pL5Row + nextP];
          if (l5Id === 0) {
            ahead[k] = finishByLetter[nextS * ctxStride + pFl];
          } else {
            let v = 0;
            for (let j = slotL5Start[nextS], e = slotL5End[nextS]; j < e; j++) {
              if (slotL5Id[j] === l5Id) {
                v = slotL5Finish[j];
                break;
              }
            }
            ahead[k] = v;
          }
        }
        for (let k = 0; k < len2; k++) {
          const nextP = lo2 + k;
          if (checkMr && misreadMatrix[pMrBase + spellingOf[nextP]] === 1) {
            ahead[len1 + k] = 0;
            continue;
          }
          const nextS = nextSlotBase2 + k;
          const l5Id = pairToL5[pL5Row + nextP];
          if (l5Id === 0) {
            ahead[len1 + k] = finishByLetter[nextS * ctxStride + pFl];
          } else {
            let v = 0;
            for (let j = slotL5Start[nextS], e = slotL5End[nextS]; j < e; j++) {
              if (slotL5Id[j] === l5Id) {
                v = slotL5Finish[j];
                break;
              }
            }
            ahead[len1 + k] = v;
          }
        }

        const from = slotFrom[s];
        const fBase = s * ctxStride;
        const fixedRow = fixedP3Row[p];
        if (fixedRow >= 0) {
          const r1 = p3G1 + fixedRow * len1;
          let s3 = 0;
          for (let k = 0; k < len1; k++) s3 += p3GM[r1 + k] * ahead[k];
          if (len2 > 0) {
            const r2 = p3G2 + fixedRow * len2;
            for (let k = 0; k < len2; k++) s3 += p3GM[r2 + k] * ahead[len1 + k];
          }
          if (from < 0) {
            finishByLetter[fBase] = s3;
          } else {
            const lc = posLetterCount[from];
            const lBase = from * ctxStride;
            for (let li = 0; li < lc; li++) {
              const pl = posLetters[lBase + li];
              const l4Id = ctxL4[pl * stride + p];
              if (l4Id === 0) {
                finishByLetter[fBase + pl] = s3;
              } else {
                const dot4 = l4Packed
                  ? packedDot(l4Packed, l4Count, l4Local, l4G1 + l4Id, l4G2 + l4Id, len1, len2, ahead)
                  : sparseDot(l4Csr, l4Id, numL4, g1, lo1, len1, g2, lo2, len2, ahead);
                finishByLetter[fBase + pl] = l4Alpha[l4Id] * s3 + dot4 * l4InvDenom[l4Id];
              }
            }
          }
        } else {
          const r1 = p1G1 + pFl * len1;
          let s1 = 0;
          for (let k = 0; k < len1; k++) s1 += p1GM[r1 + k] * ahead[k];
          if (len2 > 0) {
            const r2 = p1G2 + pFl * len2;
            for (let k = 0; k < len2; k++) s1 += p1GM[r2 + k] * ahead[len1 + k];
          }
          const has3 = l3Has[p];
          const dot3 = !has3 ? 0 : l3Packed
            ? packedDot(l3Packed, l3Count, l3Local, l3G1 + p, l3G2 + p, len1, len2, ahead)
            : sparseDot(l3Csr, p, stride, g1, lo1, len1, g2, lo2, len2, ahead);
          const a3 = l3Alpha[p];
          const d3 = l3InvDenom[p];
          const lc = posLetterCount[from];
          const lBase = from * ctxStride;
          for (let li = 0; li < lc; li++) {
            const pl = posLetters[lBase + li];
            const ctx = pl * stride + p;
            const l2Id = ctxL2[ctx];
            let s2: number;
            if (l2Id === 0) {
              s2 = s1;
            } else {
              const rr1 = p2G1 + l2Id * len1;
              let sum2 = 0;
              for (let k = 0; k < len1; k++) sum2 += p2GM[rr1 + k] * ahead[k];
              if (len2 > 0) {
                const rr2 = p2G2 + l2Id * len2;
                for (let k = 0; k < len2; k++) sum2 += p2GM[rr2 + k] * ahead[len1 + k];
              }
              s2 = sum2;
            }
            const s3 = has3 ? a3 * s2 + dot3 * d3 : s2;
            const l4Id = ctxL4[ctx];
            if (l4Id === 0) {
              finishByLetter[fBase + pl] = s3;
            } else {
              const dot4 = l4Packed
                ? packedDot(l4Packed, l4Count, l4Local, l4G1 + l4Id, l4G2 + l4Id, len1, len2, ahead)
                : sparseDot(l4Csr, l4Id, numL4, g1, lo1, len1, g2, lo2, len2, ahead);
              finishByLetter[fBase + pl] = l4Alpha[l4Id] * s3 + dot4 * l4InvDenom[l4Id];
            }
          }
        }

        for (let j = slotL5Start[s], e = slotL5End[s]; j < e; j++) {
          const l5Id = slotL5Id[j];
          const dot5 = l5Packed
            ? packedDot(l5Packed, l5Count, l5Local, l5G1 + l5Id, l5G2 + l5Id, len1, len2, ahead)
            : sparseDot(l5Csr, l5Id, numL5, g1, lo1, len1, g2, lo2, len2, ahead);
          slotL5Finish[j] = l5Alpha[l5Id] * finishByLetter[fBase + l5BeforeFl[l5Id]] + dot5 * l5InvDenom[l5Id];
        }
      }
    }
  };

  return {
    id,
    couldWrite: spellingCheck(rawByKey, rawLetters, config.oneLetterWords),
    write: ({ syllables, rand, trace, acceptsLength, affixed, prefixed, following }) => {
      const ownScratch = !scratchInUse;
      const sc = ownScratch ? sharedScratch : createScratch(ctxStride);
      if (ownScratch) scratchInUse = true;
      try {
        const spelling = startFittedSpelling(syllables, trace);
        const { phones } = spelling;
        const n = phones.length;
        const wholeVowel = n === 1 && phones[0].segment === "nucleus" && !affixed && !following;
        const standalone = wholeVowel ? config.oneLetterWords?.get(phones[0].soundAtSpelling) : undefined;
        const stressed = n > 0 && !!syllables[phones[n - 1].syllableIndex].stress;

        ensurePhoneCapacity(sc, n, ctxStride);
        const { phoneIds, g1Arr, g2Arr, joinAt } = sc;
        for (let i = 0; i < n; i++) {
          const sound = phones[i].soundAtSpelling;
          const pid = plainSoundToId.get(sound);
          if (pid === undefined) missingSound(sound);
          phoneIds[i] = pid!;
        }

        let widest = 1;
        let expectedSlots = 1;
        for (let i = 0; i < n; i++) {
          const pid = phoneIds[i];
          let g1: number;
          let g2 = 0;
          if (i === n - 1) {
            g1 = stressed ? endSG[pid] : endUG[pid];
            if (g1 < 0) missingSound(phones[i].soundAtSpelling);
          } else {
            g1 = plainG[pid];
            if (g1 < 0) missingSound(phones[i].soundAtSpelling);
            const endKind = i + 2 === n ? (stressed ? 1 : 2) : 0;
            g2 = doubleG[(pid * numPlain + phoneIds[i + 1]) * 3 + endKind];
          }
          g1Arr[i] = g1;
          g2Arr[i] = g2;
          const optCount = groupLenArr[g1] + (g2 > 0 ? groupLenArr[g2] : 0);
          if (optCount > widest) widest = optCount;
          expectedSlots += optCount;
          if (joins) {
            if (g2 > 0) {
              const after = phones[i + 2];
              joinAt[i] = joins.at(
                phones[i].soundAtSpelling,
                phones[i + 1].soundAtSpelling,
                after && { sound: after.soundAtSpelling, vowel: after.segment === "nucleus" },
              );
            } else {
              joinAt[i] = undefined;
            }
          }
        }

        ensureWidestCapacity(sc, widest);
        ensureSlotCapacity(sc, expectedSlots, ctxStride);
        const { slotStart, slotPair, slotFrom, posLetters, posLetterCount, letterSeen } = sc;

        slotStart[0] = 0;
        slotStart[1] = 1;
        slotPair[0] = ROOT_EDGE;
        slotFrom[0] = -1;
        posLetters[0] = finalLetter[ROOT_EDGE];
        posLetterCount[0] = 1;

        let sCursor = 1;
        for (let i = 1; i <= n; i++) {
          slotStart[i] = sCursor;
          let lc = 0;
          const lBase = i * ctxStride;
          const passes = i >= 2 && g2Arr[i - 2] > 0 ? 2 : 1;
          for (let pass = 0; pass < passes; pass++) {
            const from = pass === 0 ? i - 1 : i - 2;
            const g = pass === 0 ? g1Arr[i - 1] : g2Arr[i - 2];
            const lo = groupLoArr[g];
            const len = groupLenArr[g];
            for (let k = 0; k < len; k++) {
              const p = lo + k;
              slotPair[sCursor] = p;
              slotFrom[sCursor] = from;
              sCursor++;
              const fl = finalLetter[p];
              if (!letterSeen[fl]) {
                letterSeen[fl] = 1;
                posLetters[lBase + lc++] = fl;
              }
            }
          }
          for (let k = 0; k < lc; k++) letterSeen[posLetters[lBase + k]] = 0;
          posLetterCount[i] = lc;
        }
        slotStart[n + 1] = sCursor;
        const totalSlots = sCursor;

        // Discover active L5 (twoPair) histories per slot.
        const { slotL5Start, slotL5End } = sc;
        let l5Cursor = 0;
        slotL5Start[0] = 0;
        slotL5End[0] = 0;
        for (let s = 1; s < totalSlots; s++) {
          slotL5Start[s] = l5Cursor;
          const pRow = slotPair[s] * stride;
          const from = slotFrom[s];
          for (let b = slotStart[from], bEnd = slotStart[from + 1]; b < bEnd; b++) {
            const l5Id = pairToL5T[pRow + slotPair[b]];
            if (l5Id > 0) {
              if (l5Cursor >= sc.slotL5Id.length) ensureL5Capacity(sc, l5Cursor + 1);
              sc.slotL5Id[l5Cursor++] = l5Id;
            }
          }
          slotL5End[s] = l5Cursor;
        }

        let hasBlockedEnd = false;
        let hasAllowedEnd = false;
        for (let s = slotStart[n]; s < slotStart[n + 1]; s++) {
          if (misreadAtEnd[slotPair[s]]) hasBlockedEnd = true;
          else hasAllowedEnd = true;
        }
        const enforceEnd = hasBlockedEnd && hasAllowedEnd;
        computeFinish(sc, phones, enforceEnd);
        if (enforceEnd && !(sc.finishByLetter[0] > 0)) {
          computeFinish(sc, phones, false);
        }
        if (n > 0 && !(sc.finishByLetter[0] > 0)) noValidSpelling(phones, "misread");

        const { finishByLetter, slotL5Id, slotL5Finish, weights, rolls, pairsOut } = sc;
        let rollCount = 0;
        const secondSoundKey = n > 1
          ? (n === 2 ? rootEndSound(phones[1].soundAtSpelling, stressed) : phones[1].soundAtSpelling)
          : "";
        const prior0 = (oldPair: number): number => {
          const newPair = oldToNew[oldPair];
          const g = pairToGroup[newPair];
          return probExact(-1, ROOT_EDGE, newPair, g, newPair - groupLoArr[g]);
        };

        const drawPath = (limitInitial: boolean) => {
          let pCount = 0;
          const draws: FittedDraw[] | undefined = trace || wholeVowel ? [] : undefined;
          let length = 0;
          let slot = 0;
          let prevPair = -1;
          for (let i = 0; i < n;) {
            const g1 = g1Arr[i];
            const lo1 = groupLoArr[g1];
            const len1 = groupLenArr[g1];
            const g2 = g2Arr[i];
            const lo2 = groupLoArr[g2];
            const len2 = g2 > 0 ? groupLenArr[g2] : 0;
            const count = len1 + len2;
            const curPair = slotPair[slot];
            const curFl = finalLetter[curPair];
            const checkMr = hasMisread[curPair] === 1;
            const curMrBase = curPair * numSpellings;
            const curL5Row = curPair * stride;
            const nextSlotBase1 = slotStart[i + 1];
            const nextSlotBase2 = len2 > 0 ? slotStart[i + 2] + groupLenArr[g1Arr[i + 1]] : 0;
            let total = 0;
            let joined = 0;
            for (let k = 0; k < count; k++) {
              const isJoin = k >= len1;
              const localIdx = isJoin ? k - len1 : k;
              const g = isJoin ? g2 : g1;
              const nextP = (isJoin ? lo2 : lo1) + localIdx;
              if ((i === 0 && prefixed && startsWordOnly.has(nextP))
                || (checkMr && misreadMatrix[curMrBase + spellingOf[nextP]] === 1)) {
                weights[k] = 0;
                continue;
              }
              const nextS = (isJoin ? nextSlotBase2 : nextSlotBase1) + localIdx;
              const l5Id = pairToL5[curL5Row + nextP];
              let fin: number;
              if (l5Id === 0) {
                fin = finishByLetter[nextS * ctxStride + curFl];
              } else {
                fin = 0;
                for (let j = slotL5Start[nextS], e = slotL5End[nextS]; j < e; j++) {
                  if (slotL5Id[j] === l5Id) {
                    fin = slotL5Finish[j];
                    break;
                  }
                }
              }
              const w = probExact(prevPair, curPair, nextP, g, localIdx) * fin;
              weights[k] = w;
              total += w;
              if (isJoin) joined += w;
            }
            if (!(total > 0)) noValidSpelling(phones, "word-start");
            if (i === 0 && initial && (limitInitial || initial.hasLengthCap(phones[0].soundAtSpelling))) {
              const origSingles0 = sc.origSingles0;
              origSingles0.length = len1;
              for (let k = 0; k < len1; k++) origSingles0[k] = newToOld[lo1 + k];
              if (limitInitial) initial.limit(secondSoundKey, origSingles0, weights, total - joined, prior0);
              initial.limitByLength(syllables.length === 1, origSingles0, weights, total - joined);
            }
            const site = joins ? joinAt[i] : undefined;
            if (site && joined > 0 && joined < total) {
              const own = joined / total;
              const join = site(lastLetterStr[curPair], own);
              if (join !== own) {
                const scaleJoined = join / own;
                const scaleSplit = (1 - join) / (1 - own);
                total = 0;
                for (let k = 0; k < count; k++) {
                  weights[k] *= k < len1 ? scaleSplit : scaleJoined;
                  total += weights[k];
                }
              }
            }
            if (pCount >= rollCount) rolls[rollCount++] = rand();
            const roll = rolls[pCount] * total;
            let chosen = 0;
            for (let bound = weights[0]; roll >= bound && chosen < count - 1;) bound += weights[++chosen];
            const pair = chosen < len1 ? lo1 + chosen : lo2 + (chosen - len1);
            pairsOut[pCount++] = pair;
            length += letters[pair].length;
            if (draws) {
              const drawWeights = new Array<readonly [string, number]>(count);
              for (let k = 0; k < len1; k++) drawWeights[k] = [letters[lo1 + k], weights[k] / total];
              for (let k = 0; k < len2; k++) drawWeights[len1 + k] = [letters[lo2 + k], weights[len1 + k] / total];
              draws.push({ weights: drawWeights, roll: roll / total });
            }
            prevPair = curPair;
            slot = chosen < len1 ? nextSlotBase1 + chosen : nextSlotBase2 + (chosen - len1);
            i += widths[pair];
          }
          return { pCount, length, draws };
        };

        let path = drawPath(false);
        if (standalone && acceptsLength?.(1)) {
          const choice = standaloneDraw(path.draws![0], standalone);
          spelling.append(phones[0], choice.letters, choice.draw);
          return spelling.finish();
        }
        // A single letter for any other one-vowel word is a fragment learned from longer words (y, e).
        const longer = wholeVowel && !standalone ? longerDraw(path.draws![0]) : undefined;
        if (longer) {
          spelling.append(phones[0], longer.letters, longer.draw);
          return spelling.finish();
        }
        const first = pairsOut[0];
        const origFirst = newToOld[first];
        // Both spellings must pass on this attempt. A rejected proposal or a
        // fallback therefore keeps its original spelling and score.
        if (initial && acceptsLength && n > 1 && initial.canReplace(origFirst, secondSoundKey) && acceptsLength(path.length)) {
          const saved = pairsOut.slice(0, path.pCount);
          const alternative = drawPath(true);
          const group = letters[pairsOut[0]];
          const prefix = (group + (alternative.pCount > 1 ? letters[pairsOut[1]] : "")).slice(0, 2);
          if (initial.supports(origFirst, secondSoundKey, group, prefix) && acceptsLength(alternative.length)) {
            path = alternative;
          } else {
            pairsOut.set(saved);
          }
        }
        let phone = 0;
        for (let k = 0; k < path.pCount; k++) {
          const pair = pairsOut[k];
          spelling.append(
            phones[phone],
            letters[pair],
            path.draws?.[k] ?? NO_DRAW,
            widths[pair] === 2 ? phones[phone + 1] : undefined,
          );
          phone += widths[pair];
        }
        return spelling.finish();
      } finally {
        if (ownScratch) scratchInUse = false;
      }
    },
  };
}
