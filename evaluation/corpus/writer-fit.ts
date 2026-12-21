/**
 * Count the aligned corpus into the fitted writer tables (#604 W4).
 *
 * One aligned root is one vote. Each one-sound pair counts its letters under
 * its sound. Each pair that starts at a sound followed by another sound is a
 * decision a left-to-right writer makes: either one pair spells both sounds
 * (`joint`), or a one-sound pair spells the first and the second follows
 * (`split`). Only sequences with at least one joint pair are kept, since the
 * others are always split.
 *
 * Every fit leaves out the roots CMU reads by their letters' names and the
 * roots the aligner gives a vowel sound to letters with no vowel letter (see
 * `isLeftOutOfFit`), so all three tables are fitted from the same roots. The
 * pair tables also drop a one-sound pair whose letters too few of those
 * roots hold for its sound (`MIN_ONE_SOUND_PAIR_ROOTS`).
 */
import { ROOT_EDGE, rootEndSound, type FittedPairBigramTable } from "../../src/core/writers/fitted-pair-bigram-data.js";
import { joinContext, type FittedPairJoinTable, type JoinCounts } from "../../src/core/writers/fitted-pair-join-data.js";
import { ROOT_START } from "../../src/core/writers/fitted-pair-letter-levels.js";
import type { FittedPairTrigramTable } from "../../src/core/writers/fitted-pair-trigram-data.js";
import type { AlignedPair, AlignedRoot, AlignedSound } from "./writer-alignment-corpus.js";

export type LetterCounts = Readonly<Record<string, number>>;
export interface SequenceCounts {
  readonly split: number;
  readonly joint: LetterCounts;
}
export interface WriterTableCounts {
  readonly sounds: Readonly<Record<string, LetterCounts>>;
  readonly sequences: Readonly<Record<string, SequenceCounts>>;
}

const bump = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

/** Each letter's English name, in the aligned corpus's sounds. */
const LETTER_NAMES: Readonly<Record<string, readonly string[]>> = {
  a: ["eɪ"], b: ["b", "i:"], c: ["s", "i:"], d: ["d", "i:"], e: ["i:"], f: ["ɛ", "f"], g: ["dʒ", "i:"],
  h: ["eɪ", "tʃ"], i: ["aɪ"], j: ["dʒ", "eɪ"], k: ["k", "eɪ"], l: ["ɛ", "l"], m: ["ɛ", "m"], n: ["ɛ", "n"],
  o: ["əʊ"], p: ["p", "i:"], q: ["k", "j", "u"], r: ["ɑ", "r"], s: ["ɛ", "s"], t: ["t", "i:"], u: ["j", "u"],
  v: ["v", "i:"], w: ["d", "ʌ", "b", "ə", "l", "j", "u"], x: ["ɛ", "k", "s"], y: ["w", "aɪ"], z: ["z", "i:"],
};

/** Names the rule `isLeftOutOfFit` applies, for the tables' `source`. */
export const LEFT_OUT_RULE = "letter-name-and-vowelless-pair-roots-v1";

/** Whether every letter of the root is read by its name, in order, as CMU reads `r` /ɑ r/ and `ems` /i: ɛ m ɛ s/. */
export function isReadByLetterNames(root: AlignedRoot): boolean {
  const sounds = root.pairs.flatMap(pair => pair.sounds.map(({ sound }) => sound));
  let at = 0;
  for (const letter of root.spelling) {
    const name = LETTER_NAMES[letter];
    if (!name || name.some((sound, k) => sounds[at + k] !== sound)) return false;
    at += name.length;
  }
  return at === sounds.length;
}

/** Whether a spelling has no vowel letter, as the abbreviations `nth` and `ms` have. */
export const hasNoVowelLetter = (spelling: string): boolean => !/[aeiouy]/.test(spelling);

const isVowelSound = ({ slot }: AlignedSound): boolean => slot === "nucleus";

/** Whether a pair spells /ə/ and one consonant, in either order, as `l` does in `giggly` and `s` /z ə/ in `-ism`. */
const isSyllabicConsonant = ({ sounds }: AlignedPair): boolean =>
  sounds.length === 2 && sounds.some(({ sound }) => sound === "ə") && sounds.some(sound => !isVowelSound(sound));

/** Whether a pair is `r` for /ɚ/, as in `acquirer`. */
const isRForEr = ({ letters, sounds }: AlignedPair): boolean =>
  letters === "r" && sounds.length === 1 && sounds[0].sound === "ɚ";

/**
 * Whether a pair gives a vowel sound to letters with no vowel letter, as the
 * aligner's `t` for /eɪ/ in `ballet` and `w` for /u/ in `nephew` do. A
 * syllabic consonant and `r` for /ɚ/ are English and do not count.
 */
export const spellsVowelWithoutVowelLetter = (pair: AlignedPair): boolean =>
  hasNoVowelLetter(pair.letters) && pair.sounds.some(isVowelSound) && !isSyllabicConsonant(pair) && !isRForEr(pair);

/**
 * Whether the fit leaves a root out. CMU lists letters and spelled-out
 * abbreviations as words; fitted from them, a pair writer learns `r` for
 * /ɑ r/ and spells a whole root that way. A root with a pair that gives a
 * vowel sound to no vowel letter is misaligned; fitted from it, a pair writer
 * spells final /eɪ/ as `t` or `h`.
 */
export const isLeftOutOfFit = (root: AlignedRoot): boolean =>
  isReadByLetterNames(root) || hasNoVowelLetter(root.spelling) || root.pairs.some(spellsVowelWithoutVowelLetter);

const fitted = (roots: Iterable<AlignedRoot>): AlignedRoot[] => [...roots].filter(root => !isLeftOutOfFit(root));

/** Most frequent first, ties by letters. */
const ranked = (counts: ReadonlyMap<string, number>): LetterCounts =>
  Object.fromEntries([...counts].sort(([a, x], [b, y]) => y - x || compare(a, b)));

export function fitWriterTable(roots: Iterable<AlignedRoot>): WriterTableCounts {
  const sounds = new Map<string, Map<string, number>>();
  const joint = new Map<string, Map<string, number>>();
  const split = new Map<string, number>();
  for (const { pairs } of fitted(roots)) {
    pairs.forEach((pair, index) => {
      const [first, second] = pair.sounds;
      if (second) {
        const key = `${first.sound} ${second.sound}`;
        if (!joint.has(key)) joint.set(key, new Map());
        bump(joint.get(key)!, pair.letters);
        return;
      }
      if (!sounds.has(first.sound)) sounds.set(first.sound, new Map());
      bump(sounds.get(first.sound)!, pair.letters);
      const next = pairs[index + 1]?.sounds[0];
      if (next) bump(split, `${first.sound} ${next.sound}`);
    });
  }
  const sequences: Record<string, SequenceCounts> = {};
  for (const key of [...joint.keys()].sort(compare)) {
    sequences[key] = { split: split.get(key) ?? 0, joint: ranked(joint.get(key)!) };
  }
  return {
    sounds: Object.fromEntries([...sounds.keys()].sort(compare).map(sound => [sound, ranked(sounds.get(sound)!)])),
    sequences,
  };
}

export type PairBigramCounts = Pick<FittedPairBigramTable, "pairs" | "follows">;

/**
 * A root's pairs as the pair tables key them: letters and sounds, joined by
 * spaces, with the root's last sound under its end key (`rootEndSound`), so
 * the pair that ends a root is counted apart from the same pair inside one.
 */
export function pairKeys({ pairs }: AlignedRoot): string[] {
  const last = pairs.length - 1;
  return pairs.map((pair, index) => [pair.letters, ...pair.sounds.map(({ sound, stress }, k) =>
    index === last && k === pair.sounds.length - 1 ? rootEndSound(sound, stress !== "unstressed") : sound)].join(" "));
}

/** A pair's letters and plain sounds. */
const plainPairKey = ({ letters, sounds }: AlignedPair): string => [letters, ...sounds.map(({ sound }) => sound)].join(" ");

/** How many of `roots` hold each pair that `pick` takes, by `plainPairKey`. */
function rootsHolding(roots: readonly AlignedRoot[], pick: (pair: AlignedPair) => boolean): Map<string, number> {
  const holders = new Map<string, number>();
  for (const { pairs } of roots) for (const key of new Set(pairs.filter(pick).map(plainPairKey))) bump(holders, key);
  return holders;
}

/**
 * The fewest fitted roots that must hold a one-sound pair's letters for its
 * sound, anywhere in the root and at any stress, for the pair tables to keep
 * it. One or two roots are no evidence of how English spells a sound: the
 * aligner's `r` for /w/ is in `croissant` alone and `pb` for /b/ only in
 * `cupboard` and `raspberry`, and fitted from them the writer spelled /kw/ as
 * `cr` (#486). The roots are pooled across the end keys because a spelling
 * that ends few roots is no rarer for that: `dd` for /d/ ends two fitted roots
 * and is in 85.
 */
export const MIN_ONE_SOUND_PAIR_ROOTS = 3;

const spellsOneSound = ({ sounds }: AlignedPair): boolean => sounds.length === 1;

/**
 * The one-sound pairs, keyed by `pairKeys`, whose letters fewer than
 * `MIN_ONE_SOUND_PAIR_ROOTS` of `roots` hold for the same plain sound.
 */
function rareOneSoundPairs(roots: readonly AlignedRoot[]): Set<string> {
  const holders = rootsHolding(roots, spellsOneSound);
  const rare = new Set<string>();
  for (const root of roots) {
    pairKeys(root).forEach((key, index) => {
      const pair = root.pairs[index];
      if (spellsOneSound(pair) && holders.get(plainPairKey(pair))! < MIN_ONE_SOUND_PAIR_ROOTS) rare.add(key);
    });
  }
  return rare;
}

/**
 * `dropped`, with each pair that only ever follows a dropped pair, until none
 * is left. No count would reach such a pair, so the writer never draws it, yet
 * it hides the keys looked up after it (`rootEndLookups`): `u` for /ʊ/ ends
 * only `milieu`, after the rare `ie` for /j/, and kept alone it left the
 * writer no spelling for a root that ends in /ʊ/.
 */
function withUnreached(chains: readonly string[][], dropped: Set<string>): Set<string> {
  for (let size = -1; size !== dropped.size;) {
    size = dropped.size;
    const reached = new Set(chains.flatMap(chain => chain.filter((_, i) => i === 0 || !dropped.has(chain[i - 1]))));
    for (const key of chains.flat()) if (!reached.has(key)) dropped.add(key);
  }
  return dropped;
}

/**
 * Count the aligned roots as chains of pairs between root edges, keyed by
 * `pairKeys`. Pairs are numbered most frequent first, ties by key, after the
 * edge. The left-out rule reads the plain sounds, so it runs before the keys
 * mark the end. A one-sound pair whose letters fewer than
 * `MIN_ONE_SOUND_PAIR_ROOTS` roots hold for its sound gets no number, nor
 * does a pair that only follows such a pair, and no count is made to or from
 * either; the rest of its root is counted as before.
 */
export function fitPairBigramTable(roots: Iterable<AlignedRoot>): PairBigramCounts {
  const kept = fitted(roots);
  const chains = kept.map(pairKeys);
  const dropped = withUnreached(chains, rareOneSoundPairs(kept));
  const frequency = new Map<string, number>();
  for (const key of chains.flat()) if (!dropped.has(key)) bump(frequency, key);
  const keys = ["", ...[...frequency].sort(([a, x], [b, y]) => y - x || compare(a, b)).map(([key]) => key)];
  const index = new Map(keys.map((key, i) => [key, i]));
  const follows = keys.map(() => new Map<number, number>());
  for (const chain of chains) {
    const ids = [ROOT_EDGE, ...chain.map(key => index.get(key)), ROOT_EDGE];
    for (let k = 1; k < ids.length; k++) {
      const [last, id] = ids.slice(k - 1, k + 1);
      if (last !== undefined && id !== undefined) follows[last].set(id, (follows[last].get(id) ?? 0) + 1);
    }
  }
  return { pairs: keys, follows: follows.map(next => [...next].sort(([a], [b]) => a - b).flat()) };
}

export type PairTrigramCounts = Pick<FittedPairTrigramTable, "pairCount" | "histories" | "follows">;

/**
 * Count what follows each two-pair history, numbering pairs as `pairs` (from
 * `fitPairBigramTable` on the same roots) does. The edge opens a root once,
 * so a root's first pair has no two-pair history. A pair `pairs` lacks, as a
 * rare one-sound pair, is in no count. Histories are in pair order.
 */
export function fitPairTrigramTable(roots: Iterable<AlignedRoot>, pairs: readonly string[]): PairTrigramCounts {
  const index = new Map(pairs.map((key, i) => [key, i]));
  const follows = new Map<number, Map<number, number>>();
  for (const root of fitted(roots)) {
    const ids = [ROOT_EDGE, ...pairKeys(root).map(key => index.get(key)), ROOT_EDGE];
    for (let k = 2; k < ids.length; k++) {
      const [before, last, id] = ids.slice(k - 2, k + 1);
      if (before === undefined || last === undefined || id === undefined) continue;
      const history = before * pairs.length + last;
      if (!follows.has(history)) follows.set(history, new Map());
      const next = follows.get(history)!;
      next.set(id, (next.get(id) ?? 0) + 1);
    }
  }
  const histories = [...follows.keys()].sort((a, b) => a - b);
  return {
    pairCount: pairs.length,
    histories: histories.flatMap(history => [Math.floor(history / pairs.length), history % pairs.length]),
    follows: histories.map(history => [...follows.get(history)!].sort(([a], [b]) => a - b).flat()),
  };
}

export type PairJoinCounts = Pick<FittedPairJoinTable, "windows">;

const spellsTwoSounds = ({ sounds }: AlignedPair): boolean => sounds.length === 2;

/**
 * The two-sound pairs that two or more of `roots` hold. One root is no
 * evidence of how English joins two sounds: the aligner's `s` for /k s/ in
 * `angst` and `t` for /t w/ in `repertoire` are each in one root only.
 */
function sharedTwoSoundPairs(roots: readonly AlignedRoot[]): Set<string> {
  return new Set([...rootsHolding(roots, spellsTwoSounds)].filter(([, count]) => count > 1).map(([key]) => key));
}

/** The sound after two sounds, as the join table keys it. */
const joinAfter = (sound: AlignedSound | undefined) => sound && { sound: sound.sound, vowel: isVowelSound(sound) };

/**
 * Count, for each two plain sounds that a pair in two or more fitted roots
 * spells as one, how often a pair that starts at the first sound spells
 * both (joined) and how often it spells the first alone with the second
 * after it (split), keyed by the last letter written before it and the
 * sound after (`joinContext`). A two-sound pair only one root holds is not
 * counted either way. Windows and contexts are in key order.
 */
export function fitPairJoinTable(roots: Iterable<AlignedRoot>): PairJoinCounts {
  const kept = fitted(roots);
  const shared = sharedTwoSoundPairs(kept);
  const isCounted = (pair: AlignedPair) => !spellsTwoSounds(pair) || shared.has(plainPairKey(pair));
  const windows = new Map<string, Map<string, [number, number]>>();
  for (const key of shared) windows.set(key.split(" ").slice(1).join(" "), new Map());
  for (const { pairs } of kept) {
    const sounds = pairs.flatMap(pair => pair.sounds);
    let at = 0;
    pairs.forEach((pair, index) => {
      const i = at;
      at += pair.sounds.length;
      const contexts = sounds[i + 1] && windows.get(`${sounds[i].sound} ${sounds[i + 1].sound}`);
      if (!contexts || !isCounted(pair)) return;
      const key = joinContext(index === 0 ? ROOT_START : pairs[index - 1].letters.slice(-1), joinAfter(sounds[i + 2]));
      const counts = contexts.get(key) ?? [0, 0];
      counts[spellsTwoSounds(pair) ? 0 : 1]++;
      contexts.set(key, counts);
    });
  }
  const sorted = <T>(map: ReadonlyMap<string, T>) => [...map].sort(([a], [b]) => compare(a, b));
  return {
    windows: Object.fromEntries(sorted(windows).map(([window, contexts]) =>
      [window, Object.fromEntries(sorted(contexts)) as Record<string, JoinCounts>])),
  };
}
