import type { LanguageConfig, RootRepetitionPolicy } from "../config/language.js";
import type { ClusterContext, GenerationMode, Phoneme, Syllable, SyllableShapePlan } from "../types.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";
import { isStop } from "../utils/phonemes.js";
import { excludedAfterOnset } from "./rime-compatibility.js";
import { weightMatchingCoda } from "./root-repetition.js";
import { adjustBoundary, repairVowelHiatus } from "./segment-boundaries.js";
import type { RNG } from "../utils/random.js";
import {
  buildCluster,
  clusterCandidateRejection,
  findClusterWeightMultiplier,
  getClusterWeightMap,
  NO_CLUSTER_WEIGHT,
  selectPhoneme,
  type ClusterBuildingRuntime,
  type LegacyClusterData,
} from "./cluster-building.js";
import {
  buildPrefixSet,
  CLUSTER_WEIGHT_BAN_THRESHOLD,
  isBannedWordFinalCoda,
  type PhonotacticTables,
} from "./phonotactic-tables.js";
import {
  repairClusters,
  repairFinalCoda,
  repairClusterShape,
  repairHAfterBackVowel,
} from "./repair.js";
import { clearBannedSecondaryStress } from "./stress-repair.js";
import {
  alternateUnstressedRootNuclei,
  repairRootNuclei,
  repairStressedNuclei,
} from "./nucleus-repair.js";
import { applyStress } from "./pronounce.js";
import {
  engineWordContext,
  type RepairId,
  type RootBuildInput,
  type RootEngine,
  type VarietyRules,
} from "./root-engine.js";
import { noDraws } from "./stage-streams.js";
import { traceStage, type TraceCollector } from "./trace.js";
import type { CodaExtensionRejectionReason } from "./trace.js";

/** Shared tables plus legacy-private weight and repetition data. */
export type LegacySelectionRuntime = ClusterBuildingRuntime;

export type { LegacyClusterData, PhonotacticTables };
export {
  buildCluster,
  isOrdinaryClusterCandidate,
  isValidCluster,
} from "./cluster-building.js";
export { buildPrefixSet } from "./phonotactic-tables.js";

type FinalCodasByNucleus = Map<string, Map<number, [Phoneme[], number][]>>;

interface SelectionCursor {
  rand: RNG;
  syllables: Syllable[];
  syllableCount: number;
  currSyllableIndex: number;
  rootRepetition?: RootRepetitionPolicy;
  trace?: Pick<TraceCollector, "recordStructural">;
}

/** Shared empty set for ClusterContext.ignoreSet when no phonemes should be ignored. */
const _emptySet: ReadonlySet<string> = Object.freeze(new Set<string>());

/**
 * Last element, or undefined for an empty array. Avoids `arr[arr.length - 1]`
 * on empty arrays, which V8 resolves as a slow named-property lookup of "-1".
 */
function lastItem<T>(items: readonly T[]): T | undefined {
  return items.length > 0 ? items[items.length - 1] : undefined;
}

// ---------------------------------------------------------------------------
// Syllable picking
// ---------------------------------------------------------------------------

function pickOnset(
  rt: LegacySelectionRuntime,
  context: SelectionCursor,
  isStartOfWord: boolean,
  monosyllabic: boolean,
  targetLength?: number,
): Phoneme[] {
  const prevSyllable = context.syllables[context.currSyllableIndex - 1];
  const isFollowingNucleus = prevSyllable && prevSyllable.coda.length === 0;
  const syllableCount = context.syllableCount;
  const { onsetLength } = rt.config.generationWeights;

  const rand = context.rand;
  const polysyllabicWeights = isFollowingNucleus
    ? onsetLength.followingNucleus
    : syllableCount >= 3 && onsetLength.long
      ? onsetLength.long
      : onsetLength.default;
  const maxLength =
    targetLength ??
    (monosyllabic
      ? getWeightedOption(onsetLength.monosyllabic, rand)
      : getWeightedOption(polysyllabicWeights, rand));

  if (maxLength === 0) return [];

  const toIgnore = prevSyllable
    ? new Set(prevSyllable.coda.map((coda) => coda.sound))
    : _emptySet;
  const prevNucleus = isFollowingNucleus
    ? prevSyllable.nucleus.at(-1)
    : undefined;
  const bannedFirstOnset = prevNucleus
    ? rt.nucleusRepair.rimes.followingOnset?.get(prevNucleus.sound)
    : undefined;
  const boundaryWeights = rt.clusterWeights?.boundary;
  const previousCoda = boundaryWeights && prevSyllable && lastItem(prevSyllable.coda);

  return buildCluster(rt, {
    rand,
    position: "onset",
    cluster: [],
    clusterSounds: [],
    ignoreSet: toIgnore,
    isStartOfWord,
    isEndOfWord: false,
    syllableCount,
    maxLength,
    followingOpenNucleus: !!isFollowingNucleus,
    bannedFirstOnset,
    firstOnsetWeights: previousCoda && boundaryWeights?.get(previousCoda.sound),
  });
}

function tripleNucleusPenalty(
  context: SelectionCursor,
): ClusterContext["repetitionPenalty"] {
  const policy = context.rootRepetition;
  const multiplier = policy?.tripleNucleusMultiplier;
  if (multiplier === undefined || multiplier === 1 || context.currSyllableIndex < 2
    || context.syllableCount < (policy?.minimumNucleusSyllables ?? 3)) return;
  const { syllables } = context;
  const sound = syllables[context.currSyllableIndex - 1].nucleus[0]?.sound;
  if (sound && sound === syllables[context.currSyllableIndex - 2].nucleus[0]?.sound) {
    return { sound, multiplier };
  }
}

function matchingCodaPenalty(
  policy: LanguageConfig["rootRepetition"],
  onset: readonly Phoneme[],
): ClusterContext["repetitionPenalty"] {
  const sound = lastItem(onset)?.sound;
  if (!policy || !sound) return;
  const overrides = policy.matchingCodaOverrides;
  const multiplier = overrides && Object.hasOwn(overrides, sound)
    ? overrides[sound]
    : policy.matchingCodaMultiplier;
  if (multiplier !== undefined && multiplier !== 1) return { sound, multiplier };
}

function pickNucleus(
  rt: LegacySelectionRuntime,
  context: SelectionCursor,
  isStartOfWord: boolean,
  isEndOfWord: boolean,
  onset: readonly Phoneme[],
  plannedCodaLength: number,
): Phoneme[] {
  return buildCluster(rt, {
    rand: context.rand,
    position: "nucleus",
    cluster: [],
    clusterSounds: [],
    ignoreSet: _emptySet,
    isStartOfWord,
    isEndOfWord,
    nucleusWordEdges: {
      initial: isStartOfWord && onset.length === 0,
      final: isEndOfWord && plannedCodaLength === 0,
    },
    forbidOpenCheckedFinal: rt.nucleusRepair.forbidOpenCheckedFinal,
    excludedAfterOnset: excludedAfterOnset(onset, "nucleus", rt.nucleusRepair.rimes.onsetRime),
    maxLength: 1,
    syllableCount: context.syllableCount,
    repetitionPenalty: tripleNucleusPenalty(context),
  });
}

function codaExtensionRejection(
  candidate: Phoneme,
  rt: LegacySelectionRuntime,
  context: ClusterContext,
): CodaExtensionRejectionReason | undefined {
  const reason = clusterCandidateRejection(candidate, rt, context, "extension");
  if (reason) return reason;
  if (
    !rt.clusterLimits &&
    context.cluster.length + 1 > rt.config.syllableStructure.maxCodaLength
  )
    return "length";
  if (rt.allowedFinalSet && !rt.allowedFinalSet.has(candidate.sound))
    return "word-final";
  // A completed extension must be licensed itself, not merely lead toward a
  // longer listed cluster which this operation will never finish building.
  if (rt.attestedCodaSet && context.cluster.length > 0) {
    const completed = [...context.clusterSounds, candidate.sound].join("|");
    if (!rt.attestedCodaSet.has(completed)) return "attestation";
  }
  return undefined;
}

function canExtendCoda(
  candidate: Phoneme,
  rt: LegacySelectionRuntime,
  clusterContext: ClusterContext,
  context: SelectionCursor,
  extension: "finalS" | "nasalStopExtension",
): boolean {
  const reason = codaExtensionRejection(candidate, rt, clusterContext);
  if (!reason) return true;
  context.trace?.recordStructural({
    event: "codaExtensionRejected",
    extension,
    candidate: candidate.sound,
    coda: [...clusterContext.clusterSounds],
    reason,
    syllableIndex: context.currSyllableIndex,
  });
  return false;
}

function appendCoda(candidate: Phoneme, context: ClusterContext): void {
  context.cluster.push(candidate);
  context.clusterSounds.push(candidate.sound);
}

/** Validate corpus choices against the audited whitelist and the root coda rules. */
function prepareRootFinalCodas(
  rt: LegacySelectionRuntime,
  weights: Readonly<Record<string, number>>,
): FinalCodasByNucleus {
  const clusters = Object.entries(weights).map(([key, weight]) => ({
    sounds: key.split(","), weight,
  }));
  const audited = clusters.map(choice => choice.sounds);
  const codaRuntime: LegacySelectionRuntime = {
    ...rt,
    attestedCodaSet: new Set(audited.map(sounds => sounds.join("|"))),
    attestedCodaPrefixSet: buildPrefixSet(audited),
  };
  const codaPhones = new Map(rt.positionPhonemes.coda.map(phoneme => [phoneme.sound, phoneme]));
  const byNucleus: FinalCodasByNucleus = new Map();
  for (const nucleus of rt.positionPhonemes.nucleus) {
    const byLength: Map<number, [Phoneme[], number][]> = new Map();
    for (const { sounds, weight } of clusters) {
      const last = sounds[sounds.length - 1];
      if (rt.allowedFinalSet && !rt.allowedFinalSet.has(last)) continue;
      const context: ClusterContext = {
        rand: noDraws("Root-final coda preparation must not consume RNG."),
        position: "coda",
        cluster: [],
        clusterSounds: [],
        ignoreSet: _emptySet,
        isStartOfWord: false,
        isEndOfWord: true,
        syllableCount: 1,
        maxLength: sounds.length,
        nucleus: [nucleus],
      };
      for (const sound of sounds) {
        // A known corpus phone can be unlicensed in coda position (/j/).
        const phone = codaPhones.get(sound);
        if (!phone || clusterCandidateRejection(phone, codaRuntime, context, "audited")) break;
        appendCoda(phone, context);
      }
      if (context.cluster.length !== sounds.length) continue;
      const choices = byLength.get(sounds.length) ?? [];
      choices.push([context.cluster, weight]);
      byLength.set(sounds.length, choices);
    }
    byNucleus.set(nucleus.sound, byLength);
  }
  return byNucleus;
}

function pickRootFinalCoda(
  choices: FinalCodasByNucleus,
  syllable: Syllable,
  length: number,
  rt: LegacySelectionRuntime,
  context: SelectionCursor,
): Phoneme[] {
  const byLength = choices.get(syllable.nucleus[0].sound);
  const excluded = excludedAfterOnset(syllable.onset, "coda", rt.nucleusRepair.rimes.onsetRime);
  const listed = byLength?.get(length) ?? byLength?.get(1);
  let options = excluded
    ? listed?.filter(([coda]) => !coda.some((phoneme) => excluded.has(phoneme.sound)))
    : listed;
  const penalty = matchingCodaPenalty(context.rootRepetition, syllable.onset);
  if (penalty && options) {
    options = weightMatchingCoda(options, (coda) => coda[0].sound, penalty, rt.preservedCodaInitials);
  }
  // Underfill an impossible shape so the existing root selection can retry.
  return options?.length ? getWeightedOption(options, context.rand).slice() : [];
}

function pickCoda(
  rt: LegacySelectionRuntime,
  context: SelectionCursor,
  newSyllable: Syllable,
  isEndOfWord: boolean,
  monosyllabic: boolean,
  targetLength?: number,
): Phoneme[] {
  // In plan-driven mode (targetLength set), suppress count-mutating extensions
  // when the coda already matches the plan. This avoids burning retries on
  // overshoots while still allowing mutations when the cluster builder
  // under-fills (giving mutations a chance to close the gap).
  const planDriven = targetLength !== undefined;
  const syllableCount = context.syllableCount;
  const onsetLen = newSyllable.onset.length;
  const { codaLength, probability } = rt.config.generationWeights;

  const weights: [number, number][] = monosyllabic
    ? codaLength.monosyllabic[onsetLen] ?? codaLength.monosyllabicDefault
    : [
      [
        0,
        isEndOfWord
          ? codaLength.zeroWeightEndOfWord
          : codaLength.zeroWeightMidWord,
      ],
      ...codaLength.polysyllabicNonzero,
    ];

  const rand = context.rand;
  const maxLength: number = targetLength ?? getWeightedOption(weights, rand);
  if (maxLength === 0) return [];

  const codaContext: ClusterContext = {
    rand: context.rand,
    position: "coda",
    cluster: [],
    clusterSounds: [],
    ignoreSet: _emptySet,
    isStartOfWord: false,
    isEndOfWord,
    syllableCount,
    maxLength,
    nucleus: newSyllable.nucleus,
    repetitionPenalty: matchingCodaPenalty(context.rootRepetition, newSyllable.onset),
    excludedAfterOnset: excludedAfterOnset(
      newSyllable.onset,
      "coda",
      rt.nucleusRepair.rimes.onsetRime,
    ),
  };
  const coda = buildCluster(rt, codaContext);

  // Extend word-final singleton nasal codas with their voiced homorganic stop
  // In plan-driven mode, allow mutations when coda under-filled OR exactly at
  // target (since mutations close the gap toward the phoneme count target —
  // the outer loop will reject if the total overshoots).
  const nasalExt = probability.nasalStopExtension ?? 0;
  const allowMutations = !planDriven || coda.length <= targetLength;
  if (
    allowMutations &&
    isEndOfWord &&
    nasalExt > 0 &&
    coda.length === 1 &&
    coda[0].mannerOfArticulation === "nasal" &&
    coinFlip(rand, nasalExt)
  ) {
    const nasal = coda[0];
    const stops = rt.positionPhonemes.coda.filter(
      (candidate) =>
        isStop(candidate) &&
        candidate.voiced &&
        candidate.placeOfArticulation === nasal.placeOfArticulation &&
        canExtendCoda(
          candidate,
          rt,
          codaContext,
          context,
          "nasalStopExtension",
        ),
    );
    if (stops.length > 0) {
      const stop =
        stops.length === 1 ? stops[0] : selectPhoneme(stops, codaContext, rt);
      if (stop) {
        appendCoda(stop, codaContext);
        context.trace?.recordStructural({
          event: "nasalStopExtension",
          nasal: nasal.sound,
          appendedStop: stop.sound,
          probability: nasalExt,
          syllableIndex: context.currSyllableIndex,
        });
      }
    }
  }

  if (allowMutations && isEndOfWord) {
    let finalSProbability = probability.finalS;
    let shouldSkipFinalS = false;

    if (coda.length > 0 && rt.clusterWeights?.coda) {
      const weightMap = getClusterWeightMap(
        rt.clusterWeights.coda,
        isEndOfWord,
      );

      const weight = findClusterWeightMultiplier(
        codaContext.clusterSounds,
        "s",
        weightMap,
      );
      if (weight !== NO_CLUSTER_WEIGHT) {
        finalSProbability *= weight;
        shouldSkipFinalS = weight < CLUSTER_WEIGHT_BAN_THRESHOLD;
      }
    }
    if (
      !shouldSkipFinalS &&
      isBannedWordFinalCoda(
        codaContext.clusterSounds,
        "s",
        rt.hardBannedClusters?.codaFinal ?? rt.bannedWordFinalCodas,
        rt.hardBannedClusters?.codaFinalAllowances,
      )
    ) {
      shouldSkipFinalS = true;
    }

    if (!shouldSkipFinalS && coinFlip(rand, finalSProbability)) {
      const sPhoneme = rt.positionPhonemes.coda.find(
        (phoneme) => phoneme.sound === "s",
      );
      if (
        sPhoneme &&
        canExtendCoda(sPhoneme, rt, codaContext, context, "finalS")
      ) {
        appendCoda(sPhoneme, codaContext);
        const clusterWeightApplied = finalSProbability !== probability.finalS;
        context.trace?.recordStructural({
          event: "finalS",
          probability: finalSProbability,
          clusterWeightApplied: clusterWeightApplied || undefined,
          clusterWeight:
            clusterWeightApplied && probability.finalS > 0
              ? finalSProbability / probability.finalS
              : undefined,
          syllableIndex: context.currSyllableIndex,
        });
      }
    }
  }

  return coda;
}

function generateSyllable(
  rt: LegacySelectionRuntime,
  context: SelectionCursor,
  syllablePlan: SyllableShapePlan,
  finalCodas: FinalCodasByNucleus | undefined,
): Syllable {
  const isEndOfWord = context.currSyllableIndex === context.syllableCount - 1;
  const isStartOfWord = context.currSyllableIndex === 0;
  const syllableCount = context.syllableCount;
  const monosyllabic = syllableCount === 1;

  const newSyllable: Syllable = {
    onset: [],
    nucleus: [],
    coda: [],
  };

  if (syllablePlan.onsetLength > 0) {
    newSyllable.onset = pickOnset(
      rt,
      context,
      isStartOfWord,
      monosyllabic,
      syllablePlan.onsetLength,
    );
  }

  newSyllable.nucleus = pickNucleus(
    rt,
    context,
    isStartOfWord,
    isEndOfWord,
    newSyllable.onset,
    syllablePlan.codaLength,
  );
  if (newSyllable.nucleus.length === 0)
    throw new Error(
      "No eligible nucleus for the planned base-word segment position.",
    );

  if (syllablePlan.codaLength > 0) {
    const finalChoices = isEndOfWord ? finalCodas : undefined;
    newSyllable.coda = finalChoices
      ? pickRootFinalCoda(finalChoices, newSyllable, syllablePlan.codaLength, rt, context)
      : pickCoda(rt, context, newSyllable, isEndOfWord, monosyllabic, syllablePlan.codaLength);
  }

  return newSyllable;
}

/** Draw each syllable before any boundary trim (feeds `engineDraws`). */
function drawSegments(
  rt: LegacySelectionRuntime,
  rootFinalCodas: Partial<Record<GenerationMode, FinalCodasByNucleus>>,
  plans: readonly SyllableShapePlan[],
  mode: GenerationMode,
  streams: RootBuildInput["streams"],
  rootRepetition: RootRepetitionPolicy | undefined,
  trace: TraceCollector | undefined,
): Syllable[] {
  const rand = streams("select_segments");
  const syllables: Syllable[] = new Array(plans.length);
  const cursor: SelectionCursor = {
    syllables, syllableCount: plans.length, currSyllableIndex: 0, rand, rootRepetition, trace,
  };
  const finalCodas = rootFinalCodas[mode];
  for (let i = 0; i < plans.length; i++) {
    cursor.currSyllableIndex = i;
    syllables[i] = generateSyllable(rt, cursor, plans[i], finalCodas);
  }
  return syllables;
}

/** Boundary + hiatus after the pre-boundary snapshot (RNG streams unchanged). */
function applySegmentBoundaries(
  rt: LegacySelectionRuntime,
  syllables: Syllable[],
  streams: RootBuildInput["streams"],
  trace: TraceCollector | undefined,
): void {
  for (let i = 1; i < syllables.length; i++) {
    adjustBoundary(rt, syllables[i - 1]!, syllables[i]!, streams("adjust_boundary"), i, trace);
  }
  if (syllables.length > 1) {
    repairVowelHiatus(rt.bridgePhonemeOptions, syllables, streams("repair_vowel_hiatus"), trace);
  }
}

function runRepair(
  id: RepairId,
  syllables: Syllable[],
  rt: LegacySelectionRuntime,
  trace: TraceCollector | undefined,
): void {
  switch (id) {
  case "repairClusters":
    if (rt.bannedSet) repairClusters(syllables, rt.bannedSet, rt.clusterRepair!, trace);
    return;
  case "repairFinalCoda":
    if (rt.allowedFinalSet) repairFinalCoda(syllables, rt.allowedFinalSet, trace);
    return;
  case "repairClusterShape":
    if (
      rt.clusterLimits ||
      rt.config.codaConstraints?.voicingAgreement ||
      rt.config.codaConstraints?.homorganicNasalStop
    ) {
      repairClusterShape(
        syllables,
        {
          clusterLimits: rt.clusterLimits,
          sonorityConstraints: rt.sonorityConstraints,
          codaConstraints: rt.config.codaConstraints,
          sonorityBySound: rt.sonorityBySound,
          codaAppendantSet: rt.codaAppendantSet,
          sonorityExemptSet: rt.sonorityExemptSet,
        },
        trace,
      );
    }
    return;
  case "repairHAfterBackVowel":
    repairHAfterBackVowel(syllables, trace);
    return;
  default: {
    const _exhaustive: never = id;
    void _exhaustive;
  }
  }
}

/**
 * Legacy-weighted root engine: today's selection order, then the variety's
 * structural repairs, then stress and post-stress nucleus repairs.
 */
export function createLegacyWeightedEngine(
  rt: LegacySelectionRuntime,
  rules: Pick<VarietyRules, "stress" | "nucleusRepair" | "repairs">,
): RootEngine {
  const rootFinalCodas: Partial<Record<GenerationMode, FinalCodasByNucleus>> = {};
  for (const mode of ["text", "lexicon"] as const) {
    const profile = rt.config.generationWeights.codaLength.rootFinalByMode?.[mode];
    if (profile) rootFinalCodas[mode] = prepareRootFinalCodas(rt, profile.counts);
  }

  return {
    id: "legacy-weighted",
    buildRoot(plans, input) {
      const t = input.trace;
      const word = {
        syllables: [] as Syllable[],
        pronunciation: "",
        written: { clean: "", hyphenated: "" },
      };

      // engineDraws: raw vowel+coda before first boundary adjustment (seed 17 /pt/→/p/).
      traceStage(t, "engineDraws", word, () => {
        word.syllables = drawSegments(
          rt, rootFinalCodas, plans, input.mode, input.streams, input.rootRepetition, t,
        );
      });
      traceStage(t, "generateSyllables", word, () => {
        applySegmentBoundaries(rt, word.syllables, input.streams, t);
      });

      for (const repairId of rules.repairs) {
        traceStage(t, repairId, word, () => runRepair(repairId, word.syllables, rt, t));
      }

      const context = engineWordContext(word.syllables, input, plans, noDraws(
        "Legacy engine drew outside assign_stress / post_stress_repair.",
      ));
      context.word = word;

      context.rand = input.streams("assign_stress");
      traceStage(t, "applyStress", word, () => applyStress(context, rules.stress));

      context.rand = input.streams("post_stress_repair");
      traceStage(t, "repairStressedNuclei", word, () =>
        repairStressedNuclei(context, rules.nucleusRepair),
      );
      traceStage(t, "repairNucleusWordPositions", word, () => {
        repairRootNuclei(context, rules.nucleusRepair);
        clearBannedSecondaryStress(context, rules.stress.nucleus);
      });
      const alternations = rt.config.unstressedRootNuclei;
      if (alternations?.mode === input.mode && word.syllables.length > 1) {
        traceStage(t, "alternateUnstressedRootNuclei", word, () =>
          alternateUnstressedRootNuclei(context, rules.nucleusRepair, alternations, input.affixes),
        );
      }

      return word.syllables;
    },
  };
}
