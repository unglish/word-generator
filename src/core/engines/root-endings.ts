/**
 * Whole endings for roots of three or more syllables.
 *
 * Long English roots share their endings (*-ation*, *-ology*, *-ible*). Drawing
 * those sounds one at a time seldom arrives at a shared one, so the last vowel but
 * one and everything after it are drawn together from the dictionary's counts.
 */
import type { Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import { prepareRootFinalCodas } from "../root-final-codas.js";
import { fittedClusterAllowed, rimeAccept, type FittedEdgeConfig, type FittedRules } from "./fitted-common.js";
import { createClusterResolver, prepareDistribution, sampleDistribution, type WeightedDistribution } from "./fitted-sampling.js";
import { rootLengthClass, type FittedStressLetter, type RootLengthClass } from "./fitted-data.js";

/** Fewest syllables of a root whose ending is drawn whole. */
export const ENDING_ROOT_SYLLABLES = 3;

/** The rime of the last syllable but one, and the last syllable. */
export interface RootEnding {
  readonly nucleus: readonly Phoneme[];
  readonly coda: readonly Phoneme[];
  readonly last: Readonly<Record<"onset" | "nucleus" | "coda", readonly Phoneme[]>>;
}

/** Draw an ending for the last two planned syllables, or nothing to draw them sound by sound. */
export type EndingSampler = (
  plans: readonly SyllableShapePlan[],
  stress: readonly [FittedStressLetter, FittedStressLetter],
  onset: readonly Phoneme[],
  rand: RNG,
) => RootEnding | undefined;

/** The table key: root length, the two syllables' stress, and their planned cluster lengths. */
export const endingKey = (
  length: RootLengthClass, stress: string, coda: number, lastOnset: number, lastCoda: number,
): string => `${length}|${stress}|${coda}|${lastOnset}|${lastCoda}`;

/**
 * Prepare the model's endings for one variety, or nothing for a model without them.
 *
 * Each context keeps one share for an unseen ending per distinct ending it has
 * (Witten–Bell), which goes to the sound-by-sound draws.
 */
export function createEndingSampler(
  config: Pick<FittedEdgeConfig, "model" | "rootFinalCodas">,
  rules: FittedRules,
  acceptsAfter: (previous: Syllable, onset: readonly Phoneme[]) => boolean,
): EndingSampler | undefined {
  const { rootEndings } = config.model;
  if (!rootEndings) return undefined;
  const { positionPhonemes } = rules.tables;
  const resolve = {
    onset: createClusterResolver(positionPhonemes.onset),
    nucleus: createClusterResolver(positionPhonemes.nucleus),
    coda: createClusterResolver(positionPhonemes.coda),
  };
  const audit = config.rootFinalCodas && prepareRootFinalCodas(rules.tables, config.rootFinalCodas);
  const medialCoda = fittedClusterAllowed(rules, "coda", false);
  const finalCoda = fittedClusterAllowed(rules, "coda", true);

  function isAudited(vowel: string, coda: readonly Phoneme[]): boolean {
    if (!audit || !coda.length) return true;
    return !!audit.get(vowel)?.get(coda.length)
      ?.some(([listed]) => listed.every((phone, i) => phone.sound === coda[i].sound));
  }

  /** The ending's phonemes, unless the variety's inventory or fixed rules exclude it. */
  function legalEnding(outcome: string): RootEnding | undefined {
    const [vowel, inner, onset, lastVowel, final] = outcome.split("/");
    const nucleus = resolve.nucleus(vowel);
    const coda = resolve.coda(inner);
    const last = { onset: resolve.onset(onset), nucleus: resolve.nucleus(lastVowel), coda: resolve.coda(final) };
    if (!nucleus || !coda || !last.onset || !last.nucleus || !last.coda) return undefined;
    const legal = medialCoda(coda) && finalCoda(last.coda) && isAudited(lastVowel, last.coda)
      && acceptsAfter({ onset: [], nucleus, coda }, last.onset) && rimeAccept(rules, last.onset, true)(last.nucleus, last.coda);
    return legal ? { nucleus, coda, last: last as RootEnding["last"] } : undefined;
  }

  const prepared = new Map<string, WeightedDistribution<readonly [RootEnding | undefined, number]> | undefined>();
  function prepare(key: string) {
    const counts = Object.entries(rootEndings![key] ?? {});
    if (!counts.length) return undefined;
    const rows = counts.map(([outcome, count]) => [legalEnding(outcome), count] as const);
    return prepareDistribution([...rows, [undefined, counts.length] as const], ([, weight]) => weight);
  }

  return (plans, [stress, lastStress], onset, rand) => {
    const length = rootLengthClass(plans.length);
    if (!length || plans.length < ENDING_ROOT_SYLLABLES) return undefined;
    const [plan, last] = plans.slice(-2);
    const key = endingKey(length, stress + lastStress, plan.codaLength, last.onsetLength, last.codaLength);
    if (!prepared.has(key)) prepared.set(key, prepare(key));
    const distribution = prepared.get(key);
    const ending = distribution && sampleDistribution(distribution, rand)[0];
    return ending && rimeAccept(rules, onset, false)([...ending.nucleus], [...ending.coda]) ? ending : undefined;
  };
}
