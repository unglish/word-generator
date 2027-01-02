/**
 * Whole endings for roots of three or more syllables.
 *
 * Long English roots share their endings (*-ation*, *-ology*, *-ible*). Drawing
 * those sounds one at a time seldom arrives at a shared one, so the last vowel but
 * one and everything after it are drawn together from the dictionary's counts.
 */
import type { FittedRootConfig } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import { memo } from "../../utils/memo.js";
import type { RNG } from "../../utils/random.js";
import type { Phonology } from "../phonology.js";
import { isLegalCluster } from "../phonology.js";
import { copySyllable } from "../root-engine.js";
import type { SyllableShapePlan } from "../shape-planner.js";
import { distribution, draw } from "./distribution.js";
import { clusterResolver, endingKey, rootLengthClass } from "./fitted-data.js";
import { codaLegality } from "./fitted-rimes.js";

/** Fewest syllables of a root whose ending is drawn whole. */
export const ENDING_ROOT_SYLLABLES = 3;

/** The last two syllables. The first has no onset, because that is drawn before the ending. */
type RootEnding = readonly [Syllable, Syllable];

export function createEndingSampler(config: FittedRootConfig, phonology: Phonology) {
  const { inventory, rimes } = phonology;
  const [onsetOf, nucleusOf, codaOf] = [inventory.onset, inventory.nucleus, inventory.coda].map(clusterResolver);
  const isLegalCoda = codaLegality(config, phonology);

  /** The ending's sounds, unless the variety rules them out. */
  function legalEnding(outcome: string): RootEnding | undefined {
    const [vowel, inner, opening, lastVowel, final] = outcome.split("/");
    const [nucleus, coda, onset, lastNucleus, lastCoda] = [nucleusOf(vowel), codaOf(inner), onsetOf(opening), nucleusOf(lastVowel), codaOf(final)];
    if (!nucleus || !coda || !onset || !lastNucleus || !lastCoda) return undefined;
    const ending: RootEnding = [
      { onset: [], nucleus: [...nucleus], coda: [...coda] }, { onset: [...onset], nucleus: [...lastNucleus], coda: [...lastCoda] },
    ];
    const legal = isLegalCoda(coda, false) && isLegalCoda(lastCoda, true) && isLegalCluster(phonology, "coda", lastCoda, true)
      && isLegalCluster(phonology, "onset", onset, false)
      && rimes.onsetFitsAfter(onset, ending[0]) && rimes.syllableFits(ending[1]);
    return legal ? ending : undefined;
  }

  /** Each context keeps one share for an unseen ending per distinct ending it has (Witten and Bell), which draws it sound by sound. */
  const endings = memo((key: string) => {
    const counts = Object.entries(config.fittedRoots.rootEndings[key] ?? {});
    return distribution([
      ...counts.map(([outcome, count]) => [legalEnding(outcome), count] as const), [undefined, counts.length],
    ]);
  });

  /** An ending for the last two planned syllables, or nothing to draw them sound by sound. */
  return (plans: readonly SyllableShapePlan[], stress: string, onset: readonly Phoneme[], rand: RNG): RootEnding | undefined => {
    const length = rootLengthClass(plans.length);
    if (!length || plans.length < ENDING_ROOT_SYLLABLES) return undefined;
    const [plan, last] = plans.slice(-2);
    const choices = endings(endingKey(length, stress.slice(-2), plan.codaLength, last.onsetLength, last.codaLength));
    if (choices.values.length === 1) return undefined;
    const ending = draw(choices, rand);
    if (!ending) return undefined;
    const opened = { ...copySyllable(ending[0]), onset: [...onset] };
    return rimes.syllableFits(opened) ? [opened, copySyllable(ending[1])] : undefined;
  };
}
