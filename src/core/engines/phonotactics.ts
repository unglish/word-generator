/** Draws roots from the inventory's weights and the sound rules alone. */
import type { FixedStressRule, PhonotacticRootConfig, RootRules, Weights } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import type { RNG } from "../../utils/random.js";
import { vowelWeight } from "../nucleus-repair.js";
import { canExtend, dropsOnset, isBannedJoin, isLegalCluster, isLegalJoin, type Phonology } from "../phonology.js";
import { createRootFinisher, type RootDraft, type RootEngine } from "../root-engine.js";
import { matchingCodaPenalty, penalizeCodas, tripleVowelPenalty } from "../root-repetition.js";
import { createShapePlanner, NO_EDGES, type SyllableShapePlan } from "../shape-planner.js";
import { adjustJoin, bridgeVowels } from "../syllable-joins.js";
import { traceStage } from "../trace.js";
import { WordHarmony } from "../vowel-harmony.js";

/** Draw without replacement. Only draw again if the first choice cannot finish the root. */
function* choices<T>(options: Weights<T>, rand: RNG): Generator<T> {
  for (let left = [...options]; left.length;) {
    const choice = getWeightedOption(left, rand);
    yield choice;
    left = left.filter(([option]) => option !== choice);
  }
}

function primaryIndex(rule: FixedStressRule, count: number): number | undefined {
  switch (rule) {
  case "first": return 0;
  case "last": return count - 1;
  case "penultimate": return Math.max(0, count - 2);
  case "none": return undefined;
  }
}

export function createPhonotacticsEngine(config: RootRules & PhonotacticRootConfig, phonology: Phonology): RootEngine {
  const { inventory, limits, rimes, vowelHarmony } = phonology;
  const { primaryBan = [] } = phonology.config.stressBans ?? {};
  const { rootRepetition, postVowelGlideMultiplier: glides = 1 } = config;
  const finishRoot = createRootFinisher(config, phonology);
  const { planShape, nearbyShapes } = createShapePlanner(config, limits, "default");

  const onsetWeight = (phoneme: Phoneme, first: boolean, afterVowel: boolean): number => (phoneme.onset ?? 0)
    * (first ? phoneme.startWord : phoneme.midWord) * (afterVowel && phoneme.mannerOfArticulation === "glide" ? glides : 1);
  const codaWeight = (phoneme: Phoneme, last: boolean): number =>
    (phoneme.coda ?? 0) * (last ? phoneme.endWord : phoneme.midWord * (phoneme.medialCodaMultiplier ?? 1));

  /** Grow legal clusters one sound at a time, likeliest path first. `weigh` can change the weights of the first sound. */
  function clusters(
    { segment, length, atEdge }: { segment: "onset" | "coda"; length: number; atEdge: boolean }, rand: RNG,
    weightOf: (phoneme: Phoneme, first: boolean) => number, weigh = (options: Weights<Phoneme>) => options,
  ): Generator<readonly Phoneme[]> {
    function* grow(cluster: readonly Phoneme[]): Generator<readonly Phoneme[]> {
      if (cluster.length === length) {
        if (isLegalCluster(phonology, segment, cluster, atEdge)) yield cluster;
        return;
      }
      const options = inventory[segment].map((phoneme) => [phoneme, weightOf(phoneme, !cluster.length)] as const)
        .filter(([phoneme, weight]) => weight > 0 && canExtend(phonology, segment, cluster, phoneme, atEdge));
      for (const phoneme of choices(cluster.length ? options : weigh(options), rand)) yield* grow([...cluster, phoneme]);
    }
    return grow([]);
  }

  function onsetFits(previous: Syllable | undefined, onset: readonly Phoneme[]): boolean {
    if (!rimes.onsetFitsAfter(onset, previous)) return false;
    return !previous || (!dropsOnset(phonology, previous, onset) && !isBannedJoin(phonology, previous.coda, onset)
      && isLegalJoin(phonology, previous.coda, onset) && rimes.nucleusFitsNextOnset(previous.nucleus[0].sound, previous.coda, onset));
  }

  /** Every syllable that can follow the ones before it, likeliest first. */
  function* nextSyllables(
    syllables: readonly Syllable[], count: number, { onsetLength, codaLength }: SyllableShapePlan, stressed: boolean, harmony: WordHarmony, rand: RNG,
  ): Generator<Syllable> {
    const previous = syllables.at(-1);
    const [index, last] = [syllables.length, syllables.length === count - 1];
    const afterVowel = previous?.coda.length === 0;
    const triple = tripleVowelPenalty(rootRepetition, syllables, count);
    for (const onset of clusters({ segment: "onset", length: onsetLength, atEdge: index === 0 }, rand, (phoneme, first) => onsetWeight(phoneme, index === 0, first && afterVowel))) {
      if (!onsetFits(previous, onset)) continue;
      const banned = rimes.bannedCodaAfter(onset);
      const penalty = matchingCodaPenalty(rootRepetition, onset);
      const shape = Array.from({ length: index + 1 }, () => ({ onset: [...onset], coda: inventory.coda.slice(0, codaLength) }));
      const vowels = inventory.nucleus.flatMap((vowel): [Phoneme, number][] => {
        const { sound } = vowel;
        const ruledOut = (stressed && primaryBan.includes(sound)) || !harmony.fits(sound) || !rimes.nucleusFitsOnset(sound, onset)
          || (last && !codaLength && phonology.config.checkedVowels?.includes(sound));
        return ruledOut ? [] : [[vowel, vowelWeight(vowel, shape, index, count) * (triple?.sound === sound ? triple.multiplier : 1)]];
      }).filter(([, weight]) => weight > 0);
      for (const vowel of choices(vowels, rand)) {
        const codas = clusters({ segment: "coda", length: codaLength, atEdge: last }, rand, (phoneme) => codaWeight(phoneme, last),
          (options) => penalty ? penalizeCodas(options, ({ sound }) => sound, penalty, rootRepetition?.preserveCodaInitials ?? []) : options);
        for (const coda of codas) {
          if (rimes.nucleusFitsCoda(vowel.sound, coda) && !coda.some(({ sound }) => banned.has(sound))) yield { onset: [...onset], nucleus: [vowel], coda: [...coda] };
        }
      }
    }
  }

  /** Search the syllables in depth, so a dead end goes back to the last choice that can avoid it. */
  function drawRoot(shape: readonly SyllableShapePlan[], rand: RNG): Syllable[] {
    const count = shape.length;
    const primary = primaryIndex(config.stress, count);
    const failed = new Set<string>();
    const extend = (syllables: readonly Syllable[], harmony: WordHarmony): Syllable[] | undefined => {
      const index = syllables.length;
      if (index === count) return [...syllables];
      const previous = syllables.at(-1);
      // What can follow depends only on the last rime and the vowel group.
      const state = [index, harmony.key, previous?.nucleus[0].sound, ...(previous?.coda ?? []).map((phoneme) => inventory.coda.indexOf(phoneme))].join(" ");
      if (failed.has(state)) return undefined;
      for (const option of nearbyShapes(shape, index, previous?.coda.length)) {
        for (const syllable of nextSyllables(syllables, count, option, index === primary, harmony, rand)) {
          const root = extend([...syllables, syllable], harmony.clone().settle([syllable.nucleus[0].sound]));
          if (root) return root;
        }
      }
      failed.add(state);
      return undefined;
    };
    const root = extend([], new WordHarmony(vowelHarmony));
    if (!root) throw new Error(`The sounds and weights allow no root with this many syllables: ${count}.`);
    return root;
  }

  const bridges = (config.hiatusPolicy?.fallbackBridgeOnsets ?? []).flatMap(([sound, weight]) => {
    const phoneme = inventory.onset.find((option) => option.sound === sound && onsetWeight(option, false, true) > 0);
    return phoneme && limits.maxOnset > 0 ? [[phoneme, weight] as const] : [];
  });
  const bridgeFits = (left: Syllable, right: Syllable, bridge: Phoneme) => onsetFits(left, [bridge]) && rimes.syllableFits({ ...right, onset: [bridge] });
  const canShorten = (left: Syllable, right: Syllable, coda: readonly Phoneme[]) => isLegalCluster(phonology, "coda", coda, false)
    && onsetFits({ ...left, coda: [...coda] }, right.onset)
    && (coda.length > 0 || glides > 0 || right.onset[0].mannerOfArticulation !== "glide");

  return {
    drawEdges: () => NO_EDGES,
    buildRoot(plan, streams, trace) {
      const shape = planShape(plan, plan.edges, streams("plan_shape"));
      const draft: RootDraft = { syllables: [] };
      if (trace) Object.assign(trace, { syllablePlans: shape, stress: { rule: config.stress } });
      traceStage(trace, "engineDraws", draft, () => { draft.syllables = drawRoot(shape, streams("select_segments")); });
      const { syllables } = draft;
      traceStage(trace, "generateSyllables", draft, () => {
        for (let i = 1; i < syllables.length; i++) {
          adjustJoin(phonology, syllables, i, { rand: streams("adjust_boundary"), trace }, (coda) => canShorten(syllables[i - 1], syllables[i], coda));
        }
        bridgeVowels(bridges, phonology, syllables, { rand: streams("repair_vowel_hiatus"), trace }, (i, bridge) => bridgeFits(syllables[i - 1], syllables[i], bridge));
      });
      const primary = primaryIndex(config.stress, syllables.length);
      finishRoot(draft, syllables.map((_, i) => i === primary ? "P" : "U").join(""), plan, streams, trace);
      return syllables;
    },
  };
}
