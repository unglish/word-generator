/**
 * Root stress drawn as one whole pattern from a dictionary's counts, before any sound.
 *
 * A pattern weighs as many roots as have it, times one factor per syllable: how
 * often a syllable with that level in that position ends the way the plan has it
 * end. Each vowel is then drawn for its level, position and ending.
 */
import getWeightedOption from "../utils/getWeightedOption.js";
import { memo } from "../utils/memo.js";
import type { RNG } from "../utils/random.js";
import { closureOf, type FittedStressTable, type StressLevelLetter, type StressPosition, type SyllableClosure } from "./fitted-stress-data.js";
import type { SyllableShapePlan } from "./shape-planner.js";

/** One stress level of syllables with one position and ending. */
export interface StressedPlace {
  readonly level: StressLevelLetter;
  /** How many of the level's syllables in this position end this way. */
  readonly share: number;
  /** How often each vowel fills this place. Empty where no dictionary root has such a syllable. */
  readonly vowels: ReadonlyMap<string, number>;
}

export interface PlannedStress {
  /** One level letter per syllable: `UPU` stresses the second of three. */
  readonly pattern: string;
  readonly probability: number;
  readonly places: readonly StressedPlace[];
}

type PlacesByLevel = Readonly<Record<StressLevelLetter, StressedPlace>>;

function placesAt(nuclei: FittedStressTable["nuclei"][StressPosition]): Readonly<Record<SyllableClosure, PlacesByLevel>> {
  const vowels = Object.entries(nuclei);
  const count = (level: number, closure: SyllableClosure) => vowels.reduce((total, [, counts]) => total + (counts[closure]?.[level] ?? 0), 0);
  const place = (level: number, letter: StressLevelLetter, closure: SyllableClosure): StressedPlace => {
    const seen = count(level, closure);
    return {
      level: letter,
      share: (seen + 0.5) / (count(level, "open") + count(level, "closed") + count(level, "beforeVowel") + 1),
      vowels: new Map(seen ? vowels.map(([vowel, counts]) => [vowel, (counts[closure]?.[level] ?? 0) / seen]) : []),
    };
  };
  const at = (closure: SyllableClosure) => ({ P: place(0, "P", closure), S: place(1, "S", closure), U: place(2, "U", closure) });
  const seenBeforeVowel = [0, 1, 2].some((level) => count(level, "beforeVowel") > 0);
  return { open: at("open"), closed: at("closed"), beforeVowel: at(seenBeforeVowel ? "beforeVowel" : "open") };
}

/** Draw the stress of roots of two syllables or more from their shape plans. */
export function createStressPlanner({ patterns, nuclei }: FittedStressTable) {
  const positions = { initial: placesAt(nuclei.initial), medial: placesAt(nuclei.medial), final: placesAt(nuclei.final) };
  const patternsOf = memo((syllables: number) => Object.entries(patterns[syllables] ?? {})
    .map(([pattern, roots]) => ({ pattern, roots, levels: [...pattern] as StressLevelLetter[] }))
    .sort((a, b) => b.roots - a.roots || (a.pattern < b.pattern ? -1 : 1)));

  return (plan: readonly SyllableShapePlan[], rand: RNG): PlannedStress => {
    const byLevel = plan.map(({ codaLength }, i) => {
      const position = i === 0 ? "initial" : i === plan.length - 1 ? "final" : "medial";
      return positions[position][closureOf(codaLength, plan[i + 1]?.onsetLength)];
    });
    const options = patternsOf(plan.length).map(({ pattern, roots, levels }): [PlannedStress, number] => {
      const places = levels.map((level, i) => byLevel[i][level]);
      const weight = places.reduce((product, { share }) => product * share, roots);
      return [{ pattern, probability: weight, places }, weight];
    });
    const drawn = getWeightedOption(options, rand);
    return { ...drawn, probability: drawn.probability / options.reduce((total, [, weight]) => total + weight, 0) };
  };
}
