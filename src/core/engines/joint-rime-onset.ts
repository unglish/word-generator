/**
 * Draws roots from a dictionary's counts, one syllable at a time: an onset for the
 * sound before it, a vowel for the onset, and a coda from the rimes that start with
 * the vowel. Roots of three or more syllables usually take everything from the last
 * vowel but one as a single ending instead (`root-endings.ts`).
 */
import type { FittedRootConfig, RootRules } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import { soundsOf } from "../../utils/phonemes.js";
import type { RNG } from "../../utils/random.js";
import type { StressedPlace } from "../fitted-stress.js";
import { createStressPlanner } from "../fitted-stress.js";
import { isLegalCluster, type Phonology } from "../phonology.js";
import { createRootFinisher, type RootDraft, type RootEngine } from "../root-engine.js";
import { matchingCodaPenalty, tripleVowelPenalty } from "../root-repetition.js";
import { createShapePlanner, type RootEdges } from "../shape-planner.js";
import { adjustJoin, alternateOnsets, bridgeVowels, dropBannedSounds, dropMedialCoda } from "../syllable-joins.js";
import { traceStage, type RootSize, type WordTrace } from "../trace.js";
import { fittedPosition, rootLengthClass } from "./fitted-data.js";
import { createOnsetSampler } from "./fitted-onsets.js";
import { codaLegality, createCodaSampler, createFinalRimes } from "./fitted-rimes.js";
import { createVowelSampler } from "./fitted-vowels.js";
import { createEndingSampler } from "./root-endings.js";

/** A root's only syllable always has the main stress, and its own counts. */
const ONLY_SYLLABLE: { pattern: string; places: readonly StressedPlace[] } = {
  pattern: "P", places: [{ level: "P", share: 1, vowels: new Map() }],
};

const lastSound = ({ nucleus, coda }: Syllable): string => (coda.at(-1) ?? nucleus[0]).sound;

/** Draw the root's first onset, last coda and touching vowels from dictionary roots of the same size. */
function createEdgeSampler({ finalCodaLengths, initialOnsetLengths, vowelPairs }: FittedRootConfig, { limits: { maxOnset, maxCoda } }: Phonology) {
  return ({ syllables, phonemes }: RootSize, rand: RNG): RootEdges => {
    const consonants = phonemes - syllables;
    const codas = finalCodaLengths[syllables]?.[phonemes]?.filter(([length]) =>
      length <= maxCoda && consonants - length <= maxOnset * syllables + maxCoda * (syllables - 1)) ?? [];
    const finalCoda = codas.length ? getWeightedOption(codas, rand) : undefined;
    if (finalCoda === undefined || syllables === 1) return { finalCoda, vowelPairs: [] };
    const capacity = maxOnset + maxCoda;
    const medial = (onset: number) => consonants - finalCoda - onset;
    const onsets = initialOnsetLengths[syllables]?.[phonemes]?.[finalCoda]?.filter(([length]) =>
      length <= maxOnset && medial(length) >= 0 && medial(length) <= (syllables - 1) * capacity) ?? [];
    if (!onsets.length) return { finalCoda, vowelPairs: [] };
    const initialOnset = getWeightedOption(onsets, rand);
    const pairs = Object.entries(vowelPairs[syllables]?.[medial(initialOnset)] ?? {})
      .map(([pattern, count]): [number[], number] => [pattern ? pattern.split(",").map(Number) : [], count])
      .filter(([touching]) => medial(initialOnset) <= (syllables - 1 - touching.length) * capacity);
    return { finalCoda, initialOnset, vowelPairs: pairs.length > 1 ? getWeightedOption(pairs, rand) : pairs[0]?.[0] ?? [] };
  };
}

export function createJointRimeOnsetEngine(config: RootRules & FittedRootConfig, phonology: Phonology): RootEngine {
  const { fittedRoots, fittedStress, rootRepetition, medialCodaDrops, medialOnsetAlternations } = config;
  const { rimes } = phonology;
  const finalRimes = createFinalRimes(fittedRoots);
  const planStress = createStressPlanner(fittedStress);
  const { planShape } = createShapePlanner(config, phonology.limits, "followingNucleus");
  const drawOnset = createOnsetSampler(config, phonology);
  const drawVowel = createVowelSampler(fittedRoots, phonology, finalRimes);
  const drawCoda = createCodaSampler(config, fittedStress, phonology, finalRimes);
  const drawEnding = createEndingSampler(config, phonology);
  const finishRoot = createRootFinisher(config, phonology);
  const isLegalCoda = codaLegality(config, phonology);
  const bridges = (config.hiatusPolicy?.fallbackBridgeOnsets ?? []).flatMap(([sound, weight]) => {
    const phoneme = phonology.phonemeBySound.get(sound);
    return phoneme && isLegalCluster(phonology, "onset", [phoneme], false) ? [[phoneme, weight] as const] : [];
  });

  /** Whether the repetition policy would hold back any sound of a whole ending. */
  const repeats = (syllables: readonly Syllable[]) => [syllables.length - 2, syllables.length - 1].some((i) => {
    const { onset, nucleus, coda } = syllables[i];
    return tripleVowelPenalty(rootRepetition, syllables.slice(0, i), syllables.length)?.sound === nucleus[0].sound
      || (coda.length > 0 && matchingCodaPenalty(rootRepetition, onset)?.sound === coda[0].sound);
  });

  function buildRoot(plan: Parameters<RootEngine["buildRoot"]>[0], streams: Parameters<RootEngine["buildRoot"]>[1], trace: WordTrace | undefined): Syllable[] {
    const shape = planShape(plan, plan.edges, streams("plan_shape"));
    const count = shape.length;
    const stress = count > 1 ? planStress(shape, streams("assign_stress")) : ONLY_SYLLABLE;
    const rand = streams("select_segments");
    const draft: RootDraft = { syllables: [] };
    if (trace) {
      trace.syllablePlans = shape;
      if ("probability" in stress) trace.stress = { pattern: stress.pattern, probability: stress.probability };
    }

    const onsetAt = (i: number, previous: Syllable | undefined, fits: (onset: readonly Phoneme[]) => boolean) => drawOnset({
      pos: fittedPosition(i, count), previous: previous && lastSound(previous), length: shape[i].onsetLength,
      weakCoda: i > 0 && i === count - 1 && stress.pattern.endsWith("U") ? shape[i].codaLength : undefined,
    }, (onset) => rimes.onsetFitsAfter(onset, previous) && fits(onset), rand);

    function drawSyllable(i: number, codaLength: number, onset: Phoneme[]): Syllable {
      const previous = draft.syllables.at(-1);
      const pos = fittedPosition(i, count);
      const place = stress.places[i];
      const rootLength = pos === "final" ? rootLengthClass(count) : undefined;
      const vowel = drawVowel({
        pos, place, onset, codaLength, rootLength,
        previousVowel: previous && !onset.length && !previous.coda.length ? previous.nucleus[0].sound : undefined,
        penalty: tripleVowelPenalty(rootRepetition, draft.syllables, count),
      }, rand);
      return { onset, nucleus: [vowel], coda: drawCoda({ pos, stress: place.level, rootLength, onset, vowel, length: codaLength }, rand) };
    }

    traceStage(trace, "engineDraws", draft, () => {
      for (let i = 0; i < count; i++) {
        const onset = onsetAt(i, draft.syllables.at(-1), () => true);
        const ending = i === count - 2 ? drawEnding(shape, stress.pattern, onset, rand) : undefined;
        if (ending && !repeats([...draft.syllables, ...ending])) {
          draft.syllables.push(...ending);
          trace?.structural.push({
            event: "rootEnding", syllableIndex: i,
            ending: [ending[0].nucleus, ending[0].coda, ending[1].onset, ending[1].nucleus, ending[1].coda].map((sounds) => soundsOf(sounds)).join("/"),
          });
          break;
        }
        draft.syllables.push(drawSyllable(i, shape[i].codaLength, onset));
      }
    });

    traceStage(trace, "generateSyllables", draft, () => {
      const { syllables } = draft;
      for (let i = 1; i < count; i++) {
        const [left, right] = [syllables[i - 1], syllables[i]];
        const before = lastSound(left);
        const isLegal = (coda: readonly Phoneme[]) => isLegalCoda(coda, false) && rimes.nucleusFitsCoda(left.nucleus[0].sound, coda);
        dropMedialCoda(medialCodaDrops, syllables, i, isLegal, { rand: streams("adjust_boundary"), trace });
        adjustJoin(phonology, syllables, i, { rand: streams("adjust_boundary"), trace });
        if (lastSound(left) === before) continue;
        // The onset was drawn for the sound that is gone, so draw one for its new neighbor.
        const fits = (onset: readonly Phoneme[]) => rimes.syllableFits({ ...right, onset: [...onset] });
        const onset = onsetAt(i, left, fits);
        if (!fits(onset)) continue;
        trace?.structural.push({ event: "onsetNeighborRedraw", before: soundsOf(right.onset), after: soundsOf(onset), syllableIndex: i });
        right.onset = onset;
      }
      bridgeVowels(bridges, phonology, syllables, { rand: streams("repair_vowel_hiatus"), trace }, (i) => !plan.edges.vowelPairs.includes(i));
    });
    traceStage(trace, "repairClusters", draft, () => dropBannedSounds(phonology, draft.syllables, trace));
    finishRoot(draft, stress.pattern, plan, streams, trace);
    traceStage(trace, "alternateMedialOnset", draft, () => alternateOnsets(medialOnsetAlternations, phonology, draft.syllables, trace));
    return draft.syllables;
  }

  return { drawEdges: createEdgeSampler(config, phonology), buildRoot };
}
