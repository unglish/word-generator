/**
 * Count the aligned roots into the fitted writer tables (#604 W4). Each root
 * has one vote.
 *
 * All three tables leave out the same misread roots (`isLeftOutOfFit`) and
 * correct the same misaligned ones (`withDoubledC`). The pair tables also drop
 * a one-sound pair that too few roots hold (`MIN_PAIR_ROOTS`).
 */
import {
  FITTED_PAIR_BIGRAM_TABLE_VERSION, ROOT_EDGE, rootEndSound, type FittedPairBigramTable, type FittedTableSource,
} from "../../src/core/writers/fitted-pair-bigram-data.js";
import { FITTED_PAIR_JOIN_TABLE_VERSION, joinContext, type FittedPairJoinTable } from "../../src/core/writers/fitted-pair-join-data.js";
import { ROOT_START } from "../../src/core/writers/fitted-pair-letter-levels.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION, type FittedPairTrigramTable } from "../../src/core/writers/fitted-pair-trigram-data.js";
import type { FittedSpellings } from "../../src/core/writers/fitted-tables.js";
import { alignedDigest, type AlignedPair, type AlignedRoot, type AlignedSound } from "./aligned-corpus.js";
import { bump, byCount, ensure, rows, type Tally } from "./tallies.js";
import { ALIGNMENT_VERSION } from "./writer-alignment.js";

export type SourcePins = Pick<FittedTableSource, "cmu" | "phaseOne" | "codaAudit">;

/** Each letter's English name, in the aligned corpus's sounds. */
const LETTER_NAMES: Readonly<Record<string, string>> = {
  a: "eɪ", b: "b i:", c: "s i:", d: "d i:", e: "i:", f: "ɛ f", g: "dʒ i:", h: "eɪ tʃ", i: "aɪ", j: "dʒ eɪ", k: "k eɪ",
  l: "ɛ l", m: "ɛ m", n: "ɛ n", o: "əʊ", p: "p i:", q: "k j u", r: "ɑ r", s: "ɛ s", t: "t i:", u: "j u", v: "v i:",
  w: "d ʌ b ə l j u", x: "ɛ k s", y: "w aɪ", z: "z i:",
};

/** Names the rule `isLeftOutOfFit` applies, for the tables' `source`. */
export const LEFT_OUT_RULE = "letter-name-and-vowelless-pair-roots-v1";

const soundsOf = (pairs: readonly AlignedPair[]): string =>
  pairs.flatMap(({ sounds }) => sounds.map(({ sound }) => sound)).join(" ");

/** Whether every letter of the root is read by its name, in order, as CMU reads `r` /ɑ r/ and `ems` /i: ɛ m ɛ s/. */
export const isReadByLetterNames = ({ spelling, pairs }: AlignedRoot): boolean =>
  soundsOf(pairs) === [...spelling].map(letter => LETTER_NAMES[letter]).join(" ");

/** Whether a spelling has no vowel letter, as the abbreviations `nth` and `ms` have. */
export const hasNoVowelLetter = (spelling: string): boolean => !/[aeiouy]/.test(spelling);

const isVowelSound = ({ slot }: AlignedSound): boolean => slot === "nucleus";

/**
 * Whether a pair gives a vowel sound to letters with no vowel letter, as the
 * aligner's `t` for /eɪ/ in `ballet` and `w` for /u/ in `nephew` do. English
 * has two such spellings, which do not count: /ə/ and a consonant, in either
 * order, as `l` in `giggly` and `s` /z ə/ in `-ism`, and `r` for /ɚ/, as in
 * `acquirer`.
 */
export function spellsVowelWithoutVowelLetter({ letters, sounds }: AlignedPair): boolean {
  const isSyllabicConsonant = sounds.length === 2
    && sounds.some(({ sound }) => sound === "ə") && sounds.some(sound => !isVowelSound(sound));
  const isRForEr = letters === "r" && sounds.length === 1 && sounds[0].sound === "ɚ";
  return hasNoVowelLetter(letters) && sounds.some(isVowelSound) && !isSyllabicConsonant && !isRForEr;
}

/**
 * Whether the fit leaves a root out. CMU lists letters and spelled-out
 * abbreviations as words; fitted from them, a pair writer learns `r` for
 * /ɑ r/ and spells a whole root that way. A root with a pair that gives a
 * vowel sound to no vowel letter is misaligned; fitted from it, a pair writer
 * spells final /eɪ/ as `t` or `h`.
 */
export const isLeftOutOfFit = (root: AlignedRoot): boolean =>
  isReadByLetterNames(root) || hasNoVowelLetter(root.spelling) || root.pairs.some(spellsVowelWithoutVowelLetter);

/** A pair's letters and plain sounds, joined by spaces. */
const pairKey = (pair: AlignedPair): string => `${pair.letters} ${soundsOf([pair])}`;

/**
 * A root's pairs as the pair tables key them: `pairKey`, with the root's last
 * sound under its end key (`rootEndSound`), so the pair that ends a root is
 * counted apart from the same pair inside one.
 */
function pairKeys({ pairs }: AlignedRoot): string[] {
  const end = pairs.at(-1)?.sounds.at(-1);
  return pairs.map(({ letters, sounds }) => [letters, ...sounds.map(sound =>
    sound === end ? rootEndSound(sound.sound, sound.stress !== "unstressed") : sound.sound)].join(" "));
}

/** Names the correction `withDoubledC` makes, for the tables' `source`. */
const CORRECTED_RULE = "doubled-c-before-yur-v1";
/** The aligner's pairs for the "ccur" of `accurate`, and the letters English spells each with. */
const MISREAD_CCUR = ["c k", "c j", "ur ɚ"];
const CCUR_LETTERS = ["cc", "u", "r"];

/**
 * The root with its "ccur" read as `cc` for /k/, `u` for /j/ and `r` for /ɚ/,
 * as the aligner reads the `cc` and `u` of `accuse`, or the root itself when
 * its pairs need no correction. The aligner gives the second `c` of
 * `accurate`, `accuracy` and `inaccuracies` to /j/; fitted from them, a pair
 * writer spells /j/ as `c` anywhere.
 */
export function withDoubledC(root: AlignedRoot): AlignedRoot {
  const keys = root.pairs.map(pairKey);
  const at = keys.findIndex((_, i) => MISREAD_CCUR.every((key, k) => keys[i + k] === key));
  if (at < 0) return root;
  return { ...root, pairs: root.pairs.map((pair, i) => ({ ...pair, letters: CCUR_LETTERS[i - at] ?? pair.letters })) };
}

/** The roots every table is fitted from, corrected. */
const fitted = (roots: readonly AlignedRoot[]): AlignedRoot[] =>
  roots.filter(root => !isLeftOutOfFit(root)).map(withDoubledC);

/** How many of `roots` hold each pair of this many sounds, by `pairKey`. */
function rootsHolding(roots: readonly AlignedRoot[], soundCount: number): Tally {
  const holders: Tally = new Map();
  for (const { pairs } of roots) {
    for (const key of new Set(pairs.filter(({ sounds }) => sounds.length === soundCount).map(pairKey))) bump(holders, key);
  }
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
const MIN_PAIR_ROOTS = 3;

/**
 * The pairs, keyed by `pairKeys`, that the pair tables drop: the rare ones,
 * and any pair that only ever follows a dropped one. No count would reach such
 * a pair, so the writer never draws it, yet it hides the keys looked up after
 * it (`rootEndLookups`): `u` for /ʊ/ ends only `milieu`, after the rare `ie`
 * for /j/, and kept alone it left the writer no spelling for a root that ends
 * in /ʊ/.
 */
function droppedPairs(roots: readonly AlignedRoot[]): ReadonlySet<string> {
  const holders = rootsHolding(roots, 1);
  const isRare = (pair: AlignedPair) => (holders.get(pairKey(pair)) ?? Infinity) < MIN_PAIR_ROOTS;
  const dropped = new Set(roots.flatMap(root => pairKeys(root).filter((_, i) => isRare(root.pairs[i]))));
  const chains = roots.map(pairKeys);
  for (let size = -1; size !== dropped.size;) {
    size = dropped.size;
    const reached = new Set(chains.flatMap(chain => chain.filter((_, i) => i === 0 || !dropped.has(chain[i - 1]))));
    for (const key of chains.flat()) if (!reached.has(key)) dropped.add(key);
  }
  return dropped;
}

/** Each root as pair numbers between two root edges. A pair that `pairs` lacks has no number. */
function* numberedChains(roots: readonly AlignedRoot[], pairs: readonly string[]) {
  const index = new Map(pairs.map((key, i) => [key, i]));
  for (const root of roots) yield [ROOT_EDGE, ...pairKeys(root).map(key => index.get(key)), ROOT_EDGE];
}

type Followers = Map<number, number>;
/** Count one pair after one history. */
function countFollower(follows: Map<number, Followers>, history: number, id: number): void {
  const next = ensure(follows, history, () => new Map());
  next.set(id, (next.get(id) ?? 0) + 1);
}
const flatRow = (followers: Followers | undefined): number[] => [...followers ?? []].sort(([a], [b]) => a - b).flat();

/**
 * Count the aligned roots as chains of pairs between root edges, keyed by
 * `pairKeys`. Pairs are numbered most frequent first, ties by key, after the
 * edge. A dropped pair gets no number and no count is made to or from it; the
 * rest of its root is counted as before.
 */
export function fitPairBigramTable(roots: readonly AlignedRoot[]): Pick<FittedPairBigramTable, "pairs" | "follows"> {
  const kept = fitted(roots);
  const dropped = droppedPairs(kept);
  const frequency: Tally = new Map();
  for (const key of kept.flatMap(pairKeys)) if (!dropped.has(key)) bump(frequency, key);
  const pairs = ["", ...byCount(frequency).map(([key]) => key)];
  const follows = new Map<number, Followers>();
  for (const chain of numberedChains(kept, pairs)) {
    for (const [k, id] of chain.entries()) {
      const last = chain[k - 1];
      if (last !== undefined && id !== undefined) countFollower(follows, last, id);
    }
  }
  return { pairs, follows: pairs.map((_, i) => flatRow(follows.get(i))) };
}

/**
 * Count what follows each two-pair history, numbering pairs as `pairs` (from
 * `fitPairBigramTable` on the same roots) does. The edge opens a root once,
 * so a root's first pair has no two-pair history. Histories are in pair order.
 */
export function fitPairTrigramTable(
  roots: readonly AlignedRoot[], pairs: readonly string[],
): Pick<FittedPairTrigramTable, "pairCount" | "histories" | "follows"> {
  const follows = new Map<number, Followers>();
  for (const chain of numberedChains(fitted(roots), pairs)) {
    for (const [k, id] of chain.entries()) {
      const before = chain[k - 2], last = chain[k - 1];
      if (before === undefined || last === undefined || id === undefined) continue;
      countFollower(follows, before * pairs.length + last, id);
    }
  }
  const histories = [...follows.keys()].sort((a, b) => a - b);
  return {
    pairCount: pairs.length,
    histories: histories.flatMap(history => [Math.floor(history / pairs.length), history % pairs.length]),
    follows: histories.map(history => flatRow(follows.get(history))),
  };
}

/**
 * Count, for each two plain sounds that a pair in two or more fitted roots
 * spells as one, how often a pair that starts at the first sound spells
 * both (joined) and how often it spells the first alone with the second
 * after it (split), keyed by the last letter written before it and the
 * sound after (`joinContext`).
 *
 * A two-sound pair that one root holds is not counted either way. It is no
 * evidence of how English joins two sounds: the aligner's `s` for /k s/ in
 * `angst` and `t` for /t w/ in `repertoire` are each in one root only.
 */
export function fitPairJoinTable(roots: readonly AlignedRoot[]): Pick<FittedPairJoinTable, "windows"> {
  const kept = fitted(roots);
  const shared = new Set([...rootsHolding(kept, 2)].filter(([, count]) => count > 1).map(([key]) => key));
  const windows = new Map<string, Map<string, [joined: number, split: number]>>(
    [...shared].map(key => [key.slice(key.indexOf(" ") + 1), new Map()]));
  for (const { pairs } of kept) {
    const sounds = pairs.flatMap(pair => pair.sounds);
    let at = 0;
    for (const [index, pair] of pairs.entries()) {
      const [first, second, after] = sounds.slice(at, at + 3);
      at += pair.sounds.length;
      const contexts = second && windows.get(`${first.sound} ${second.sound}`);
      const joined = pair.sounds.length === 2;
      if (!contexts || (joined && !shared.has(pairKey(pair)))) continue;
      const key = joinContext(pairs[index - 1]?.letters.slice(-1) ?? ROOT_START,
        after && { sound: after.sound, vowel: isVowelSound(after) });
      ensure(contexts, key, () => [0, 0])[joined ? 0 : 1]++;
    }
  }
  return { windows: rows(windows, contexts => rows(contexts, counts => counts)) };
}

/** Fit the three tables that one writer draws from. `pins` says what the aligned roots were built from. */
export function fitSpellings(aligned: readonly AlignedRoot[], pins: SourcePins): FittedSpellings {
  const leftOut = aligned.filter(isLeftOutOfFit).length;
  const source: FittedTableSource = {
    alignment: ALIGNMENT_VERSION,
    alignedDigest: alignedDigest(aligned),
    ...pins,
    roots: aligned.length - leftOut,
    leftOut: { rule: LEFT_OUT_RULE, roots: leftOut },
    corrected: { rule: CORRECTED_RULE, roots: aligned.filter(root => withDoubledC(root) !== root).length },
    weighting: "one vote per aligned audited root",
  };
  const bigrams: FittedPairBigramTable = { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, ...fitPairBigramTable(aligned) };
  return {
    bigrams,
    trigrams: { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, ...fitPairTrigramTable(aligned, bigrams.pairs) },
    joins: { version: FITTED_PAIR_JOIN_TABLE_VERSION, source, ...fitPairJoinTable(aligned) },
  };
}
