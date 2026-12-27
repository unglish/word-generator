import { englishVariety, type StackedSuffixes } from "../../src/config/english-variety.js";
import { americanEnglish } from "../../src/config/english.js";
import { createGenerator } from "../../src/index.js";
import type { MappedRootRow } from "./fit-tables.js";
import { MIN_SUFFIX_FORMS, suffixOf } from "./suffix-reference.js";

export type StackedCounts = Pick<StackedSuffixes, "pairs" | "rootSyllables">;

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
  if (/^[aeiou]/.test(suffix)) {
    if (suffix === "ity" && rest.endsWith("bil")) bases.push(`${rest.slice(0, -3)}ble`);
    if (/([^aeiou])\1$/.test(rest)) bases.push(rest, rest.slice(0, -1));
    bases.push(`${rest}e`, rest);
    if (/^(?:al|ial|ian|ize|ist|ism)$/.test(suffix)) bases.push(`${rest}y`);
  } else {
    bases.push(rest);
    if (suffix === "ly") bases.push(`${rest}le`, `${rest}l`);
  }
  return bases;
}

/**
 * Count the ordinary words that are a counted form plus one more suffix, such
 * as *painters*. The root reference leaves these words out.
 */
export function countStackedSuffixes(
  words: readonly string[], roots: readonly MappedRootRow[], frequencies: Readonly<Record<string, number>>,
): StackedCounts {
  const forms = new Map(roots.flatMap(({ source, phones, surfaces }) => {
    const syllables = phones.filter(({ kind }) => kind === "vowel").length;
    return surfaces.map(({ spelling }) => [spelling, { suffix: suffixOf(source.spelling, spelling), syllables }] as const);
  }));
  const suffixes = Object.keys(frequencies).sort((a, b) => b.length - a.length);
  const canBeFirst = (first: string, second: string): boolean =>
    frequencies[first] >= MIN_SUFFIX_FORMS
    // *Lapsed* is not *lap* + *-s* + *-ed*, and *weeds* is not *we* + *-ed* + *-s*.
    && first !== "s" && !(first === "ed" && ["s", "ed", "ing"].includes(second));

  const found = new Map<string, Map<string, number[]>>();
  for (const word of words) {
    if (forms.has(word)) continue;
    for (const second of suffixes) {
      const base = basesOf(word, second).map(spelling => forms.get(spelling)).find(form => form?.suffix);
      if (!base) continue;
      const first = base.suffix!;
      if (canBeFirst(first, second)) {
        const seconds = found.get(first) ?? new Map<string, number[]>();
        seconds.set(second, [...seconds.get(second) ?? [], base.syllables]);
        found.set(first, seconds);
      }
      break;
    }
  }

  const pairs: Record<string, Record<string, number>> = {};
  const rootSyllables: Record<string, number> = {};
  for (const [first, seconds] of [...found].sort(([a], [b]) => a < b ? -1 : 1)) {
    const kept = [...seconds].filter(([, lengths]) => lengths.length >= MIN_PAIR_WORDS)
      .sort(([a, x], [b, y]) => y.length - x.length || (a < b ? -1 : 1));
    if (!kept.length) continue;
    pairs[first] = Object.fromEntries(kept.map(([second, lengths]) => [second, lengths.length]));
    for (const length of kept.flatMap(([, lengths]) => lengths)) rootSyllables[length] = (rootSyllables[length] ?? 0) + 1;
  }
  return { pairs, rootSyllables };
}

/**
 * Multiply each suffix's count until generated words use it as often as the
 * dictionary. `fittedSuffixes` follows each root's preferences, and our roots
 * are not the dictionary's, so without this -s comes out too common.
 */
export function balanceSuffixes(
  counts: StackedCounts, frequencies: Readonly<Record<string, number>>,
  { rounds = 4, words = 200_000 } = {},
): Record<string, number> {
  const sum = (row: Readonly<Record<string, number>>) => Object.values(row).reduce((total, count) => total + count, 0);
  const target = Object.fromEntries(Object.entries(frequencies).filter(([, count]) => count >= MIN_SUFFIX_FORMS)
    .map(([suffix, count]) => [suffix, count + sum(counts.pairs[suffix] ?? {})]));
  let balance = Object.fromEntries(Object.keys(target).map(suffix => [suffix, 1]));
  for (let round = 0; round < rounds; round++) {
    const { generateWord } = createGenerator(englishVariety({ ...americanEnglish, stackedSuffixes: { ...counts, balance } }));
    const used = Object.fromEntries(Object.keys(target).map(suffix => [suffix, 0]));
    for (let seed = 0; seed < words; seed++) {
      const suffix = generateWord({ seed, trace: true }).trace!.morphology?.suffix;
      if (suffix && suffix in used) used[suffix]++;
    }
    const scale = sum(used) / sum(target);
    balance = Object.fromEntries(Object.entries(balance).map(([suffix, factor]) => [suffix, factor * target[suffix] * scale / used[suffix]]));
  }
  return Object.fromEntries(Object.entries(balance).map(([suffix, factor]) => [suffix, Number(factor.toFixed(2))]));
}
