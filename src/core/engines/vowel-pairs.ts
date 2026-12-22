/**
 * Second vowels conditioned on the first, for two vowels in a row (*radio*).
 *
 * A syllable with no onset draws its vowel from its position and stress. That
 * leaves pairs English lacks, such as "ee-ee", as likely as "ee-uh". These
 * factors correct each second vowel for the first one.
 */
import type { FittedEngineTables } from "./fitted-data.js";

/** Smooth each first vowel's counts with this many pairs at the pooled shares; best of 1 to 128 on held-out roots. */
export const PRIOR_VOWEL_PAIRS = 16;

type VowelFactors = ReadonlyMap<string, number>;

/** P(second vowel | first vowel) / P(second vowel), by first vowel, then second. Unseen seconds use the prior alone. */
export function buildSecondVowelFactors(
  pairs: NonNullable<FittedEngineTables["vowelPairs"]>,
): ReadonlyMap<string, VowelFactors> {
  const seconds = new Map<string, number>();
  let all = 0;
  for (const counts of Object.values(pairs)) {
    for (const [second, count] of Object.entries(counts)) {
      seconds.set(second, (seconds.get(second) ?? 0) + count);
      all += count;
    }
  }
  return new Map(Object.entries(pairs).map(([first, counts]) => {
    const seen = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return [first, new Map([...seconds].map(([second, total]) => {
      const share = total / all;
      return [second, ((counts[second] ?? 0) + PRIOR_VOWEL_PAIRS * share) / (seen + PRIOR_VOWEL_PAIRS) / share];
    }))];
  }));
}
