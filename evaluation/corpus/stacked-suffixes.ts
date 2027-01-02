/** Count words with two suffixes, such as *painters*, and balance the suffixes they are made of. */
import { englishVariety, type StackedSuffixes } from "../../src/config/english-variety.js";
import { americanEnglish } from "../../src/config/english.js";
import { createGenerator } from "../../src/index.js";
import type { CorpusRoot } from "./roots.js";
import { MIN_SUFFIX_FORMS, suffixOf } from "./suffix-reference.js";
import { bump, byCount, byKey, ensure, sum, type Tally } from "./tallies.js";

export type StackedCounts = Pick<StackedSuffixes, "pairs" | "rootSyllables">;
type Frequencies = Readonly<Record<string, number>>;

/** Rarer pairs are mostly chance, such as *festival* as *festive* + *-al*. */
const MIN_PAIR_WORDS = 3;

/** Every spelling that could be `word` without `suffix`, the likeliest first. */
export function basesOf(word: string, suffix: string): string[] {
  if (!word.endsWith(suffix)) return [];
  const rest = word.slice(0, -suffix.length);
  if (suffix === "s") {
    if (rest.endsWith("s")) return [];
    if (rest.endsWith("ie")) return [`${rest.slice(0, -2)}y`];
    return /(?:[sxz]|[cs]h)e$/.test(rest) ? [rest.slice(0, -1), rest] : [rest];
  }
  const bases = rest.endsWith("i") ? [`${rest.slice(0, -1)}y`] : [];
  if (!/^[aeiou]/.test(suffix)) return [...bases, rest, ...suffix === "ly" ? [`${rest}le`, `${rest}l`] : []];
  if (suffix === "ity" && rest.endsWith("bil")) bases.push(`${rest.slice(0, -3)}ble`);
  if (/([^aeiou])\1$/.test(rest)) bases.push(rest, rest.slice(0, -1));
  bases.push(`${rest}e`, rest);
  if (/^(?:al|ial|ian|ize|ist|ism)$/.test(suffix)) bases.push(`${rest}y`);
  return bases;
}

/**
 * Count the ordinary words that are a counted form plus one more suffix, such
 * as *painters*. The root reference leaves these words out.
 */
export function countStackedSuffixes(
  words: readonly string[], roots: readonly CorpusRoot[], frequencies: Frequencies,
): StackedCounts {
  const forms = new Map(roots.flatMap(({ spelling, surfaces, syllables }) =>
    surfaces.map(surface => [surface, { suffix: suffixOf(spelling, surface), syllables: syllables.length }] as const)));
  const suffixes = Object.keys(frequencies).sort((a, b) => b.length - a.length);
  const canBeFirst = (first: string, second: string): boolean =>
    frequencies[first] >= MIN_SUFFIX_FORMS
    // *Lapsed* is not *lap* + *-s* + *-ed*, and *weeds* is not *we* + *-ed* + *-s*.
    && first !== "s" && !(first === "ed" && ["s", "ed", "ing"].includes(second));
  /** The longest suffix that leaves a counted form with a suffix of its own. */
  const split = (word: string) => {
    for (const second of suffixes) {
      for (const base of basesOf(word, second)) {
        const form = forms.get(base);
        if (form?.suffix) return { first: form.suffix, second, syllables: form.syllables };
      }
    }
    return undefined;
  };

  /** The root syllables of each word, by its first and then its second suffix. */
  const found = new Map<string, Map<string, number[]>>();
  for (const word of words) {
    const stacked = forms.has(word) ? undefined : split(word);
    if (!stacked || !canBeFirst(stacked.first, stacked.second)) continue;
    ensure(ensure(found, stacked.first, () => new Map<string, number[]>()), stacked.second, () => []).push(stacked.syllables);
  }

  const pairs: Record<string, Record<string, number>> = {};
  const rootSyllables: Tally = new Map();
  for (const [first, seconds] of byKey(found)) {
    const kept = [...seconds].filter(([, lengths]) => lengths.length >= MIN_PAIR_WORDS);
    if (!kept.length) continue;
    pairs[first] = Object.fromEntries(byCount(new Map(kept.map(([second, lengths]) => [second, lengths.length]))));
    for (const length of kept.flatMap(([, lengths]) => lengths)) bump(rootSyllables, String(length));
  }
  return { pairs, rootSyllables: Object.fromEntries(rootSyllables) };
}

/**
 * Multiply each suffix's count until generated words use it as often as the
 * dictionary. `fittedSuffixes` follows each root's preferences, and our roots
 * are not the dictionary's, so without this -s comes out too common.
 */
export function balanceSuffixes(
  counts: StackedCounts, frequencies: Frequencies, { rounds = 4, words = 200_000 } = {},
): Record<string, number> {
  const target = Object.entries(frequencies).filter(([, count]) => count >= MIN_SUFFIX_FORMS)
    .map(([suffix, count]) => ({ suffix, share: count + sum(Object.values(counts.pairs[suffix] ?? {})) }));
  const total = sum(target.map(({ share }) => share));
  const balance = Object.fromEntries(target.map(({ suffix }) => [suffix, 1]));
  for (let round = 0; round < rounds; round++) {
    const stackedSuffixes = { ...counts, balance: { ...balance } };
    const { generateWord } = createGenerator(englishVariety({ ...americanEnglish, stackedSuffixes }));
    const used: Tally = new Map(target.map(({ suffix }) => [suffix, 0]));
    for (let seed = 0; seed < words; seed++) {
      const suffix = generateWord({ seed, trace: true }).trace?.morphology?.suffix;
      if (suffix && used.has(suffix)) bump(used, suffix);
    }
    const scale = sum(used.values()) / total;
    for (const { suffix, share } of target) balance[suffix] = balance[suffix] * share * scale / (used.get(suffix) ?? 0);
  }
  return Object.fromEntries(Object.entries(balance).map(([suffix, factor]) => [suffix, Number(factor.toFixed(2))]));
}
