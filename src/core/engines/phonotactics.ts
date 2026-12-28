/** Draw a root from the inventory and phonotactic rules, without fitted sound counts. */
import { PHONOTACTICS_ENGINE_ID } from "../../config/builtin-ids.js";
import type { ClusterContext, Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import type { RNG } from "../../utils/random.js";
import { clusterCandidateRejection } from "../cluster-building.js";
import type { RootSection } from "../config-sections.js";
import { validateJunction } from "../junction.js";
import { inventoryNucleusWeight } from "../nucleus-position.js";
import { isHardBannedCluster, type PhonotacticTables } from "../phonotactic-tables.js";
import { rootRepairsDropOnset } from "../repair.js";
import {
  excludedCodaAfterOnset, isNucleusCompatibleWithFollowingOnset, isNucleusCompatibleWithOnset, isOnsetAllowedAfter,
} from "../rime-compatibility.js";
import { finishLexicalRoot, rootRules, type RootPhonology, type RootRules, type RootTargets, type SyllableRootEngine } from "../root-engine.js";
import { matchingCodaPenalty, tripleNucleusPenalty, weightMatchingCoda } from "../root-repetition.js";
import { primaryPositionsFor } from "../root-stress.js";
import { adjustBoundary, repairVowelHiatus } from "../segment-boundaries.js";
import { createShapePlanner, supportedShapes } from "../shape-planner.js";
import { traceStage } from "../trace.js";
import { fitsHarmony, harmonyGroup, type HarmonyGroup } from "../vowel-harmony.js";

export type PhonotacticsConfig = Pick<RootSection,
  "shape" | "edges" | "vowelPairs" | "postVowelGlideMultiplier" | "hiatusBridges" | "boundaryDrops"
  | "repairs" | "rootRepetition" | "unstressedRootNuclei">;

const none: ReadonlySet<string> = new Set();

/** Draw without replacement. Only draw again if the first choice cannot finish the root. */
function* choices<T>(options: [T, number][], rand: RNG): Generator<T> {
  while (options.length > 0) {
    const choice = getWeightedOption(options, rand);
    yield choice;
    options.splice(options.findIndex(([value]) => value === choice), 1);
  }
}

function consonantWeight(phone: Phoneme, context: ClusterContext, glideMultiplier: number): number {
  if (context.position === "onset") {
    const weight = (phone.onset ?? 0) * (context.isStartOfWord ? phone.startWord : phone.midWord);
    return phone.mannerOfArticulation === "glide" ? weight * glideMultiplier : weight;
  }
  return (phone.coda ?? 0) * (context.isEndOfWord ? phone.endWord : phone.midWord * (phone.medialCodaMultiplier ?? 1));
}

/** A listed prefix can be extended, but only a listed cluster can be emitted. */
function completeCluster(tables: PhonotacticTables, context: ClusterContext): boolean {
  const { clusterSounds, position, isEndOfWord } = context;
  if (!clusterSounds.length) return true;
  if (isEndOfWord) {
    if (tables.allowedFinalSet && !tables.allowedFinalSet.has(clusterSounds.at(-1)!)) return false;
    if (isHardBannedCluster(clusterSounds, tables.bannedWordFinalCodas)) return false;
  }
  if (tables.invalidClusterRegexes[position]?.test(clusterSounds.join(""))) return false;
  const attested = position === "onset" ? tables.attestedOnsetSet : tables.attestedCodaSet;
  return clusterSounds.length === 1 || !attested || attested.has(clusterSounds.join("|"));
}

/** Grow only legal prefixes. There is no Cartesian product of the inventory to store. */
function* clusters(
  tables: PhonotacticTables, context: ClusterContext, preserved?: ReadonlySet<string>, glideMultiplier = 1,
): Generator<Phoneme[]> {
  const { cluster, clusterSounds, position, repetitionPenalty } = context;
  if (cluster.length === context.maxLength) {
    if (completeCluster(tables, context)) yield [...cluster];
    return;
  }
  let options: [Phoneme, number][] = [];
  for (const phone of tables.positionPhonemes[position]) {
    const weight = consonantWeight(phone, context, glideMultiplier);
    if (weight <= 0 || clusterCandidateRejection(phone, tables, context, position === "coda" ? "extension" : "ordinary")) continue;
    options.push([phone, weight]);
  }
  if (!cluster.length && repetitionPenalty) {
    options = weightMatchingCoda(options, phone => phone.sound, repetitionPenalty, preserved);
  }
  for (const phone of choices(options, context.rand)) {
    cluster.push(phone);
    clusterSounds.push(phone.sound);
    yield* clusters(tables, context);
    cluster.pop();
    clusterSounds.pop();
  }
}

function allowsOnset(rules: RootRules, prev: Syllable | undefined, onset: Phoneme[]): boolean {
  const { tables, nucleusRepair: { rimes } } = rules;
  const vowel = prev?.nucleus[0].sound;
  if (!isOnsetAllowedAfter(onset, vowel, prev?.coda ?? [], rimes.onsetRime)) return false;
  if (!prev || !onset.length) return true;
  if (!prev.coda.length) {
    return !rootRepairsDropOnset(rules, prev, onset)
      && isNucleusCompatibleWithFollowingOnset(prev.nucleus[0].sound, prev.coda, onset, rimes);
  }
  if (tables.bannedSet?.has(`${prev.coda.at(-1)!.sound}|${onset[0].sound}`)) return false;
  const boundary = tables.invalidBoundary;
  if (boundary?.test([...prev.coda, ...onset].map(p => p.sound).join(""))) return false;
  return validateJunction(prev.coda, onset, tables);
}

function nuclei(
  rules: RootRules, syllables: Syllable[], syllableCount: number, onset: Phoneme[], codaLength: number,
  mustBearStress: boolean, group: HarmonyGroup,
): [Phoneme, number][] {
  const first = syllables.length === 0;
  const last = syllables.length === syllableCount - 1;
  const edges = { initial: first && !onset.length, final: last && !codaLength };
  const { rootRepetition, nucleusRepair } = rules;
  const penalty = tripleNucleusPenalty({ syllables, syllableCount, currSyllableIndex: syllables.length, rootRepetition });
  const options: [Phoneme, number][] = [];
  for (const phone of nucleusRepair.phonemes) {
    if (mustBearStress && nucleusRepair.stress.nucleus.stressedNucleusBan?.includes(phone.sound)) continue;
    if (!fitsHarmony(nucleusRepair.vowelHarmony, group, phone.sound)) continue;
    if (edges.final && nucleusRepair.checkedVowels?.includes(phone.sound)) continue;
    if (!isNucleusCompatibleWithOnset(phone.sound, onset, nucleusRepair.rimes.onsetRime)) continue;
    const weight = inventoryNucleusWeight(phone, edges, syllables.length, syllableCount);
    if (weight > 0) options.push([phone, penalty?.sound === phone.sound ? weight * penalty.multiplier : weight]);
  }
  return options;
}

export function createPhonotacticsEngine(config: PhonotacticsConfig, phonology: RootPhonology): SyllableRootEngine {
  const rules = rootRules(config, phonology);
  const { tables } = rules;
  const planner = { shape: config.shape, limits: tables };
  const preserved = new Set(config.rootRepetition?.preserveCodaInitials);
  const primaryPositions = primaryPositionsFor(rules.stress);
  // Same-sound inventory entries can still have different features at a join.
  const codaIds = new Map(tables.positionPhonemes.coda.map((phone, i) => [phone, i]));

  function* syllableChoices(
    syllables: Syllable[], count: number, { onsetLength, codaLength }: SyllableShapePlan, mustBearStress: boolean,
    group: HarmonyGroup, rand: RNG,
  ): Generator<Syllable> {
    const index = syllables.length;
    const prev = syllables[index - 1];
    const afterVowel = prev && !prev.coda.length;
    const onsets = clusters(tables, {
      position: "onset", maxLength: onsetLength, isStartOfWord: index === 0, isEndOfWord: false,
      cluster: [], clusterSounds: [], ignoreSet: none, syllableCount: count, rand,
    }, undefined, afterVowel ? config.postVowelGlideMultiplier : 1);
    for (const onset of onsets) {
      if (!allowsOnset(rules, prev, onset)) continue;
      const ignoreSet = excludedCodaAfterOnset(onset, rules.nucleusRepair.rimes.onsetRime) ?? none;
      const repetitionPenalty = matchingCodaPenalty(rules.rootRepetition, onset);
      for (const vowel of choices(nuclei(rules, syllables, count, onset, codaLength, mustBearStress, group), rand)) {
        const nucleus = [vowel];
        const codas = clusters(tables, {
          position: "coda", maxLength: codaLength, isStartOfWord: false, isEndOfWord: index === count - 1,
          cluster: [], clusterSounds: [], ignoreSet, syllableCount: count, rand, nucleus, repetitionPenalty,
        }, preserved);
        for (const coda of codas) yield { onset, nucleus, coda };
      }
    }
  }

  function draw(plans: readonly SyllableShapePlan[], { edges, stressable, excludedGroups }: RootTargets, rand: RNG): Syllable[] {
    const syllables: Syllable[] = [];
    const count = plans.length;
    const failed = new Set<string>();
    const positions = primaryPositions(count);
    const lastPrimary = positions.size ? Math.max(...positions) : undefined;
    const ban = rules.stress.nucleus.stressedNucleusBan;

    // Two prefixes with the same last rime can differ in whether an earlier vowel can carry stress, or in its harmony group.
    const extend = (needsPrimary: boolean, group?: HarmonyGroup): boolean => {
      const i = syllables.length;
      if (i === count) return !needsPrimary && !excludedGroups?.has(group);
      const prev = syllables[i - 1];
      const key = () => JSON.stringify([i, needsPrimary, group, prev?.nucleus[0].sound, prev?.coda.map(p => codaIds.get(p))]);
      if (failed.size && failed.has(key())) return false;
      const mustBearStress = (needsPrimary && i === lastPrimary) || stressable?.has(i) === true;
      for (const shape of supportedShapes(planner, plans, edges, i, prev?.coda.length)) {
        for (const syllable of syllableChoices(syllables, count, shape, mustBearStress, group, rand)) {
          syllables.push(syllable);
          const canBearStress = positions.has(i) && !ban?.includes(syllable.nucleus[0].sound);
          if (extend(needsPrimary && !canBearStress, group ?? harmonyGroup(tables.vowelHarmony, [syllable]))) return true;
          syllables.pop();
        }
      }
      failed.add(key());
      return false;
    };
    if (!extend(positions.size > 0)) throw new Error(`phonotactics: no legal ${count}-syllable root with the configured sounds and weights.`);
    return syllables;
  }

  const bridges: [Phoneme, number][] = [];
  for (const [sound, weight] of config.hiatusBridges) {
    const phone = tables.positionPhonemes.onset.find(p => p.sound === sound && (p.onset ?? 0) > 0 && p.midWord > 0);
    if (phone && tables.maxOnsetLength > 0 && !tables.invalidClusterRegexes.onset?.test(sound)) bridges.push([phone, weight]);
  }

  function canShorten(left: Syllable, right: Syllable, shorter: Phoneme[]): boolean {
    if (!shorter.length && !config.postVowelGlideMultiplier && right.onset[0]?.mannerOfArticulation === "glide") return false;
    if (shorter.length > 1 && tables.attestedCodaSet && !tables.attestedCodaSet.has(shorter.map(p => p.sound).join("|"))) return false;
    return allowsOnset(rules, { ...left, coda: shorter }, right.onset);
  }

  function canBridge(left: Syllable, right: Syllable, phone: Phoneme): boolean {
    const onset = [phone];
    const bans = rules.nucleusRepair.rimes.onsetRime;
    const excluded = excludedCodaAfterOnset(onset, bans);
    return (config.postVowelGlideMultiplier > 0 || phone.mannerOfArticulation !== "glide")
      && allowsOnset(rules, left, onset)
      && isNucleusCompatibleWithOnset(right.nucleus[0].sound, onset, bans)
      && !right.coda.some(p => excluded?.has(p.sound));
  }

  return {
    id: PHONOTACTICS_ENGINE_ID,
    ...createShapePlanner(config, tables),
    buildRoot(plans, input) {
      const word = { syllables: [] as Syllable[], pronunciation: "", written: { clean: "", hyphenated: "" } };
      traceStage(input.trace, "engineDraws", word, () => {
        word.syllables = draw(plans, input.targets, input.streams("select_segments"));
      });
      traceStage(input.trace, "generateSyllables", word, () => {
        for (let i = 1; i < word.syllables.length; i++) {
          const left = word.syllables[i - 1];
          const right = word.syllables[i];
          adjustBoundary(tables, config.boundaryDrops, left, right, input.streams("adjust_boundary"), i, input.trace,
            shorter => canShorten(left, right, shorter));
        }
        repairVowelHiatus(bridges, rules, word.syllables, input.targets.edges.vowelPairs ?? [],
          input.streams("repair_vowel_hiatus"), input.trace, canBridge);
      });
      return finishLexicalRoot(word, plans, input, rules);
    },
  };
}
