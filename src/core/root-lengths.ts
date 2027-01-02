/** Draws how many sounds and syllables a root has. */
import type { ClusterLimits, LanguageConfig } from "../config/language.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import type { RNG } from "../utils/random.js";
import type { RootSize } from "./trace.js";

type Row = readonly [phonemes: number, syllables: [count: number, weight: number][]];

const total = ([, syllables]: Row): number => syllables.reduce((sum, [, weight]) => sum + weight, 0);

export function createRootLengths(lengths: LanguageConfig["rootLengths"], { maxOnset, maxCoda }: ClusterLimits) {
  const rows = Object.entries(lengths).map(([phonemes, syllables]): Row =>
    [Number(phonemes), Object.entries(syllables).map(([count, weight]) => [Number(count), weight])]);
  const most = (syllables: number) => syllables * (1 + maxOnset + maxCoda) + 1;

  /** The phoneme counts that roots of this many syllables have, or the nearest to them that the syllables can hold. */
  function forSyllables(syllables: number): [number, number][] {
    const possible = rows.filter(([phonemes]) => phonemes >= syllables && phonemes <= most(syllables));
    const own = possible.flatMap(([phonemes, counts]): [number, number][] =>
      counts.flatMap(([count, weight]) => count === syllables && weight > 0 ? [[phonemes, weight]] : []));
    return own.length ? own : (possible.length ? possible : rows).map((row) => [row[0], total(row)]);
  }

  return (rand: RNG, syllables?: number): RootSize => {
    if (syllables !== undefined) {
      const phonemes = getWeightedOption(forSyllables(syllables), rand);
      return { syllables, phonemes: Math.max(syllables, Math.min(phonemes, most(syllables))) };
    }
    const [phonemes, counts] = getWeightedOption(rows.map((row) => [row, total(row)]), rand);
    const possible = counts.filter(([count]) => phonemes <= most(count));
    return { phonemes, syllables: getWeightedOption(possible.length ? possible : counts, rand) };
  };
}
