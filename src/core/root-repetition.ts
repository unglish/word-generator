/** Makes longer roots repeat a sound less often. */
import type { RootRepetitionPolicy, Weights } from "../config/language.js";
import type { Phoneme, Syllable } from "../types.js";

export interface RepetitionPenalty {
  readonly sound: string;
  readonly multiplier: number;
}

/** Roots shorter than this may repeat a vowel freely. */
const MIN_SYLLABLES = 3;

/** For a vowel that would follow two syllables with that same vowel. */
export function tripleVowelPenalty(
  policy: RootRepetitionPolicy | undefined, previous: readonly Syllable[], syllableCount: number,
): RepetitionPenalty | undefined {
  const sound = previous.at(-1)?.nucleus[0].sound;
  if (!policy || syllableCount < MIN_SYLLABLES || sound === undefined || sound !== previous.at(-2)?.nucleus[0].sound) return undefined;
  return { sound, multiplier: policy.tripleNucleusMultiplier };
}

/** For a coda that would start with the onset's last sound. */
export function matchingCodaPenalty(policy: RootRepetitionPolicy | undefined, onset: readonly Phoneme[]): RepetitionPenalty | undefined {
  const sound = onset.at(-1)?.sound;
  if (!policy || sound === undefined) return undefined;
  const multiplier = policy.matchingCodaOverrides[sound] ?? policy.matchingCodaMultiplier;
  return multiplier === 1 ? undefined : { sound, multiplier };
}

/** Hold back the matching codas. The codas that `preserve` lists keep their share of the whole. */
export function penalizeCodas<T>(
  options: Weights<T>, firstSound: (option: T) => string | undefined, { sound, multiplier }: RepetitionPenalty, preserve: readonly string[],
): Weights<T> {
  const isKept = (option: T) => preserve.includes(firstSound(option) ?? "") && firstSound(option) !== sound;
  const total = (rows: Weights<T>) => rows.reduce((sum, [, weight]) => sum + weight, 0);
  const matching = total(options.filter(([option]) => firstSound(option) === sound));
  const movable = total(options.filter(([option]) => !isKept(option)));
  if (matching === 0 || matching === movable) return options;
  const keptScale = 1 - matching * (1 - multiplier) / movable;
  return options.map(([option, weight]) =>
    [option, weight * (firstSound(option) === sound ? multiplier : isKept(option) ? keptScale : 1)]);
}

/** Whether changing this syllable's vowel to `target` would put the same vowel in three root syllables in a row. */
export function completesVowelTriple(root: readonly Syllable[], index: number, target: string): boolean {
  if (root.length < MIN_SYLLABLES) return false;
  const matches = (i: number) => root[i]?.nucleus[0].sound === target;
  return (matches(index - 1) && (matches(index - 2) || matches(index + 1))) || (matches(index + 1) && matches(index + 2));
}
