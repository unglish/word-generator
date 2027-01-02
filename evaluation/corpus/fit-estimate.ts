/**
 * An independent reading of the class-backoff weights in
 * `src/core/engines/fitted-common.ts`, which the engine tests compare it with.
 */
import { onsetClass } from "./engine-fit.js";
import { histogram, addCount, type Histogram } from "./joint.js";

/** The levels a vowel's share is smoothed through, broadest first: its position, the class of the sound before it, that sound. */
const levelsOf = (context: string): string[] => {
  const [position, sound] = context.split("|");
  return [position, `${position}|class ${onsetClass(sound)}`, context];
};

/** Count the vowels after each onset. The table's keys are `position|sound vowel`. */
export function estimateClassBackoff(table: Histogram, _family: "nucleusOnset", alpha: number) {
  const levels: Record<string, Histogram> = {};
  const vocabulary = new Set<string>();
  for (const [key, count] of Object.entries(table.counts)) {
    const at = key.indexOf(" ");
    const outcome = key.slice(at + 1);
    vocabulary.add(outcome);
    for (const level of levelsOf(key.slice(0, at))) addCount(levels[level] ??= histogram(), outcome, count);
  }
  return { alpha, levels, vocabulary: [...vocabulary].sort() };
}

/** Start from an even share, and mix each narrower level's counts with `alpha` votes for the share so far. */
export function outcomeProbability(
  { alpha, levels, vocabulary }: ReturnType<typeof estimateClassBackoff>, _family: "nucleusOnset", context: string, outcome: string,
): number {
  const [position, ...narrower] = levelsOf(context).map(level => levels[level] ?? histogram());
  const broadest = ((position.counts[outcome] ?? 0) + alpha) / (position.total + alpha * vocabulary.length);
  return narrower.reduce((share, { total, counts }) => ((counts[outcome] ?? 0) + alpha * share) / (total + alpha), broadest);
}
