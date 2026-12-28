/**
 * The tables the fitted writer draws from. A config names its own in
 * `fittedSpellings`, built together by `npm run fit:writer-tables`.
 */
import { checkEntries, isRecord, isWeight } from "../table-checks.js";
import { ROOT_EDGE, FITTED_PAIR_BIGRAM_TABLE_VERSION, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { FITTED_PAIR_JOIN_TABLE_VERSION, type FittedPairJoinTable } from "./fitted-pair-join-data.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION, type FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

export interface FittedSpellings {
  readonly bigrams: FittedPairBigramTable;
  readonly trigrams: FittedPairTrigramTable;
  readonly joins: FittedPairJoinTable;
}

export const oneSoundPairs = (table: FittedPairBigramTable): (readonly [string, string])[] =>
  table.pairs.filter((_, index) => index !== ROOT_EDGE).map((pair) => pair.split(" "))
    .filter((parts) => parts.length === 2).map(([letters, sound]) => [letters, sound] as const);

export function fallbackForUnseenSounds(
  table: FittedPairBigramTable,
  sounds: Iterable<string>,
  spellingFor: (sound: string) => string | undefined,
): Record<string, string> {
  const spelled = new Set(oneSoundPairs(table).map(([, sound]) => sound));
  const fallback: Record<string, string> = {};
  for (const sound of sounds) {
    if (spelled.has(sound)) continue;
    const form = spellingFor(sound);
    if (!form) throw new Error(`Neither the fitted writer table nor fallbackSpellings spells /${sound}/.`);
    fallback[sound] = form;
  }
  return fallback;
}

function checked<T extends { readonly version: string }>(
  name: keyof FittedSpellings, table: T | undefined, version: T["version"], parts: readonly (keyof T & string)[],
): T {
  if (table?.version !== version) {
    throw new Error(`fittedSpellings.${name} must be a "${version}" table. English ones are in englishConfig.spelling.fittedSpellings.`);
  }
  const missing = parts.filter((part) => !table[part]);
  if (missing.length) throw new Error(`fittedSpellings.${name} has no ${missing.join(", ")}`);
  return table;
}

const isJoinCounts = (value: unknown): boolean => Array.isArray(value) && value.length === 2 && value.every(isWeight);

/** Check tables supplied by a config. They share pair numbers, so one run must have fitted all three. */
export function validateFittedSpellings(tables: FittedSpellings | undefined): void {
  const bigrams = checked("bigrams", tables?.bigrams, FITTED_PAIR_BIGRAM_TABLE_VERSION, ["source", "pairs", "follows"]);
  const trigrams = checked("trigrams", tables?.trigrams, FITTED_PAIR_TRIGRAM_TABLE_VERSION, ["source", "histories", "follows"]);
  const joins = checked("joins", tables?.joins, FITTED_PAIR_JOIN_TABLE_VERSION, ["source", "windows"]);
  const fits = new Set([bigrams, trigrams, joins].map(({ source }) => source.alignedDigest));
  if (fits.size > 1 || trigrams.pairCount !== bigrams.pairs.length) {
    throw new Error("fittedSpellings mixes tables from different fits. Build all three with one run of npm run fit:writer-tables.");
  }
  if (bigrams.follows.length !== bigrams.pairs.length) {
    throw new Error("fittedSpellings.bigrams.follows must have a row for each pair");
  }
  if (trigrams.follows.length !== trigrams.histories.length / 2) {
    throw new Error("fittedSpellings.trigrams.follows must have a row for each history");
  }
  const isPair = (value: unknown): boolean => Number.isInteger(value) && bigrams.pairs[value as number] !== undefined;
  const isFollowers = (row: unknown): boolean => Array.isArray(row) && row.length % 2 === 0
    && row.every((value, i) => i % 2 ? isWeight(value) : isPair(value));
  checkEntries(bigrams.pairs, "fittedSpellings.bigrams.pairs", (pair) => typeof pair === "string");
  checkEntries(bigrams.follows, "fittedSpellings.bigrams.follows", isFollowers);
  checkEntries(trigrams.histories, "fittedSpellings.trigrams.histories", isPair);
  checkEntries(trigrams.follows, "fittedSpellings.trigrams.follows", isFollowers);
  checkEntries(joins.windows, "fittedSpellings.joins.windows", (contexts) =>
    isRecord(contexts) && Object.values(contexts).every(isJoinCounts));
}
