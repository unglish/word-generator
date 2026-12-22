/**
 * Vowels conditioned on the whole onset before them.
 *
 * The fitted vowel rows look at one onset sound, the last, and lean on its
 * natural class where counts are thin. So "kw" draws like any "w", and "w"
 * draws like "y", which takes "oo" often. These factors correct each onset's
 * vowels toward the ones dictionary roots have after it.
 */
import type { FittedEngineTables, FittedPos, FittedStressLetter, FittedWeightedOutcome } from "./fitted-data.js";

/**
 * Smooth each onset's counts with this many syllables at the shares the rows
 * give it. Held-out roots chose both, from 4 to 512. Most counts come from longer
 * roots, whose vowels say less about one-syllable roots, so those move less.
 */
export const PRIOR_ONSET_SYLLABLES = { mono: 256, longer: 16 } as const;

type VowelFactors = ReadonlyMap<string, number>;
type VowelRows = (pos: FittedPos, stress: FittedStressLetter) => readonly FittedWeightedOutcome[];

/**
 * P(vowel | onset) / P(vowel | `rowsFor` the onset), pooled over the positions
 * and stresses the dictionary puts the onset in. An onset it lacks has none.
 */
export function buildOnsetVowelFactors(
  table: NonNullable<FittedEngineTables["onsetVowels"]>,
  onset: string,
  prior: number,
  rowsFor: VowelRows,
): VowelFactors | undefined {
  const counts = table[onset];
  if (!counts) return undefined;
  const syllables = Object.values(counts.places).reduce((sum, count) => sum + count, 0);
  const expected = new Map<string, number>();
  for (const [place, count] of Object.entries(counts.places)) {
    const [pos, stress] = place.split(":") as [FittedPos, FittedStressLetter];
    const rows = rowsFor(pos, stress);
    const total = rows.reduce((sum, row) => sum + row.weight, 0);
    for (const { outcome, weight } of rows) {
      expected.set(outcome, (expected.get(outcome) ?? 0) + (count / syllables) * (weight / total));
    }
  }
  return new Map([...expected].map(([vowel, share]) => [
    vowel,
    ((counts.vowels[vowel] ?? 0) + prior * share) / (syllables + prior) / share,
  ]));
}
