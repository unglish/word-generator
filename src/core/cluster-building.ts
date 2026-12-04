/**
 * Shared cluster building and legality (#555 S2 / X1 D1).
 *
 * Used by the legacy-weighted engine, the fitted engines' cluster legality and
 * root-final coda checks. Morphology checks hard bans through
 * {@link matchesClusterBan} and {@link hardBanSetFor}; it does not read engine
 * cluster weights.
 */
import { getPhonemePositionWeight, type Phoneme, type ClusterContext } from "../types.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import { codaShapeRejection } from "./coda-shape.js";
import { isCheckedOpenFinalAllowed, nucleusWordPositionWeight } from "./nucleus-position.js";
import { isNucleusCodaPairAllowed } from "./rime-compatibility.js";
import { weightMatchingCoda } from "./root-repetition.js";
import type { CodaExtensionRejectionReason } from "./trace.js";
import {
  CLUSTER_WEIGHT_BAN_THRESHOLD,
  hardAllowanceSetFor,
  hardBanSetFor,
  matchesClusterBan,
  type PhonotacticTables,
} from "./phonotactic-tables.js";

/** Legacy-private fields needed while building clusters (weights and repetition). */
export interface LegacyClusterData {
  preservedCodaInitials?: ReadonlySet<string>;
  /** Weight multiplier for a glide onset after an open syllable. */
  postVowelGlideMultiplier?: number;
  clusterWeights?: {
    onset?: Map<string, number>;
    boundary?: ReadonlyMap<string, ReadonlyMap<string, number>>;
    coda?:
      | Map<string, number>
      | {
          final?: Map<string, number>;
          nonFinal?: Map<string, number>;
        };
  };
}

/** Runtime for cluster building: shared tables plus legacy weight data. */
export type ClusterBuildingRuntime = PhonotacticTables & LegacyClusterData;

const DEFAULT_POST_VOWEL_GLIDE_MULTIPLIER = 0.08;

/**
 * Last element, or undefined for an empty array. Avoids `arr[arr.length - 1]`
 * on empty arrays, which V8 resolves as a slow named-property lookup of "-1".
 */
function lastItem<T>(items: readonly T[]): T | undefined {
  return items.length > 0 ? items[items.length - 1] : undefined;
}

function getPostVowelGlideMultiplier(rt: ClusterBuildingRuntime): number {
  return (
    rt.postVowelGlideMultiplier ??
    DEFAULT_POST_VOWEL_GLIDE_MULTIPLIER
  );
}
// ---------------------------------------------------------------------------
// Sonority
// ---------------------------------------------------------------------------

function getSonority(rt: ClusterBuildingRuntime, phoneme: Phoneme): number {
  return rt.sonorityLevels.get(phoneme) ?? 0;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getClusterWeightMap(
  weightsForPosition:
    | Map<string, number>
    | { final?: Map<string, number>; nonFinal?: Map<string, number> }
    | undefined,
  isEndOfWord: boolean,
): Map<string, number> | undefined {
  if (!weightsForPosition) return undefined;
  if (typeof weightsForPosition === "object" && "final" in weightsForPosition) {
    return isEndOfWord ? weightsForPosition.final : weightsForPosition.nonFinal;
  }
  return weightsForPosition as Map<string, number>;
}

/** Sentinel: no cluster weight found. */
export const NO_CLUSTER_WEIGHT = -1;

/**
 * Find the cluster weight multiplier for a candidate phoneme sound.
 * Returns the weight (>= 0) or NO_CLUSTER_WEIGHT (-1) if no weight applies.
 */
export function findClusterWeightMultiplier(
  clusterSounds: string[],
  candidateSound: string,
  weightMap: Map<string, number> | undefined,
): number {
  if (!weightMap) return NO_CLUSTER_WEIGHT;

  // Build suffix keys without allocating arrays.
  // For clusterSounds=[a,b] and candidate=c, check: "a,b,c", "b,c", "c"
  const len = clusterSounds.length;
  for (let i = 0; i <= len; i++) {
    let suffix = "";
    for (let j = i; j < len; j++) {
      if (suffix) suffix += ",";
      suffix += clusterSounds[j];
    }
    if (suffix) suffix += ",";
    suffix += candidateSound;
    const weight = weightMap.get(suffix);
    if (weight !== undefined) return weight;
  }
  return NO_CLUSTER_WEIGHT;
}

// ---------------------------------------------------------------------------
// Cluster building
// ---------------------------------------------------------------------------

export function buildCluster(
  rt: ClusterBuildingRuntime,
  context: ClusterContext,
): Phoneme[] {
  const allPositionPhonemes = rt.positionPhonemes[context.position];
  // Reusable buffer for valid candidates — avoids allocating a new array each iteration.
  const validBuf: Phoneme[] = [];

  while (context.cluster.length < context.maxLength) {
    validBuf.length = 0;
    for (let i = 0; i < allPositionPhonemes.length; i++) {
      if (isOrdinaryClusterCandidate(allPositionPhonemes[i], rt, context)) {
        validBuf.push(allPositionPhonemes[i]);
      }
    }
    if (validBuf.length === 0) break;

    const newPhoneme = selectPhoneme(validBuf, context, rt);
    if (!newPhoneme) break;

    context.cluster.push(newPhoneme);
    context.clusterSounds.push(newPhoneme.sound);
    if (shouldStopClusterGrowth(context, rt)) break;
  }

  return context.cluster;
}

export function isOrdinaryClusterCandidate(
  p: Phoneme,
  rt: ClusterBuildingRuntime,
  context: ClusterContext,
): boolean {
  return clusterCandidateRejection(p, rt, context) === undefined;
}

export function clusterCandidateRejection(
  p: Phoneme,
  rt: ClusterBuildingRuntime,
  context: ClusterContext,
  check: "ordinary" | "extension" | "audited" = "ordinary",
): CodaExtensionRejectionReason | undefined {
  const sound = p.sound;
  const { clusterSounds } = context;

  if (context.ignoreSet.has(sound)) return "excluded";
  if (lastItem(clusterSounds) === sound) return "repetition";
  // Optional extensions may repeat a separated segment when attested (e.g. /ksts/).
  if (
    clusterSounds.includes(sound) &&
    !(check === "extension" && context.position === "coda" && rt.attestedCodaSet)
  )
    return "repetition";
  if (!isValidPosition(p, context)) return "position";
  if (check !== "ordinary") {
    const shapeReason = codaShapeRejection(
      context.cluster,
      p,
      rt.clusterLimits,
      rt.codaAppendantSet,
      rt.codaConstraints,
    );
    if (shapeReason) return shapeReason;
  }

  if (context.position === "coda" && rt.bannedCodaSet?.has(sound)) {
    return "banned-coda";
  }

  if (context.excludedAfterOnset?.has(sound)) return "onset-rime";

  if (
    context.position === "onset" &&
    clusterSounds.length === 0 &&
    context.bannedFirstOnset?.has(sound)
  ) {
    return "nucleus-onset";
  }

  if (
    context.position === "coda" &&
    context.nucleus &&
    rt.rimePolicy.rimes.nucleusCoda
  ) {
    for (const nuc of context.nucleus) {
      if (
        !isNucleusCodaPairAllowed(nuc.sound, sound, rt.rimePolicy.rimes.nucleusCoda)
      ) {
        return "nucleus-coda";
      }
    }
  }

  if (
    matchesClusterBan(
      clusterSounds,
      sound,
      hardBanSetFor(rt.hardBannedClusters, context.position, context.isEndOfWord),
      hardAllowanceSetFor(rt.hardBannedClusters, context.position, context.isEndOfWord),
    )
  ) {
    return "cluster-weight";
  }

  // Custom and legacy near-zero weights remain hard bans during selection.
  if (clusterSounds.length > 0 && rt.clusterWeights) {
    const weightsForPosition =
      context.position === "onset"
        ? rt.clusterWeights.onset
        : rt.clusterWeights.coda;
    if (weightsForPosition) {
      const weightMap = getClusterWeightMap(
        weightsForPosition,
        context.isEndOfWord,
      );
      const weight = findClusterWeightMultiplier(
        clusterSounds,
        sound,
        weightMap,
      );
      if (weight !== NO_CLUSTER_WEIGHT && weight < CLUSTER_WEIGHT_BAN_THRESHOLD) {
        return "cluster-weight";
      }
    }
  }

  if (
    context.position === "onset" &&
    rt.attestedOnsetSet &&
    clusterSounds.length > 0
  ) {
    const key = clusterSounds.join("|") + "|" + sound;
    return rt.attestedOnsetSet.has(key) || rt.attestedOnsetPrefixSet?.has(key)
      ? undefined
      : "attestation";
  }

  if (
    context.position === "coda" &&
    rt.attestedCodaSet &&
    clusterSounds.length > 0
  ) {
    const key = clusterSounds.join("|") + "|" + sound;
    if (!rt.attestedCodaSet.has(key) && !rt.attestedCodaPrefixSet?.has(key)) return "attestation";
    if (check !== "audited") return undefined;
  }

  if (!checkSonority(p, rt, context)) return "sonority";

  const regex = rt.invalidClusterRegexes[context.position];
  if (regex) {
    // Avoid allocating a temporary array for each candidate in this hot path.
    let potentialCluster = "";
    for (let i = 0; i < clusterSounds.length; i++)
      potentialCluster += clusterSounds[i];
    potentialCluster += sound;
    if (regex.test(potentialCluster)) return "pattern";
  }

  return undefined;
}

function isValidPosition(
  p: Phoneme,
  context: ClusterContext,
): boolean {
  const { position, isStartOfWord, isEndOfWord, nucleusWordEdges } = context;
  const positionWeight = getPhonemePositionWeight(p, position);
  if (position === "nucleus" && nucleusWordEdges) {
    if (
      context.forbidOpenCheckedFinal &&
      !isCheckedOpenFinalAllowed(p, nucleusWordEdges)
    ) {
      return false;
    }
    if (p.nucleusWordPosition) {
      return (
        (positionWeight === undefined || positionWeight > 0) &&
        nucleusWordPositionWeight(p, nucleusWordEdges)! > 0
      );
    }
  }
  return (
    (positionWeight === undefined || positionWeight > 0) &&
    (!isStartOfWord || p.startWord === undefined || p.startWord > 0) &&
    (!isEndOfWord || p.endWord === undefined || p.endWord > 0)
  );
}

export function isValidCluster(
  rt: ClusterBuildingRuntime,
  cluster: Phoneme[],
  position: "onset" | "coda" | "nucleus",
): boolean {
  const regex = rt.invalidClusterRegexes[position];
  if (!regex) return true;
  let potentialCluster = "";
  for (let i = 0; i < cluster.length; i++) potentialCluster += cluster[i].sound;
  return !regex.test(potentialCluster);
}

// ---------------------------------------------------------------------------
// Sonority checks
// ---------------------------------------------------------------------------

function checkSonority(
  p: Phoneme,
  rt: ClusterBuildingRuntime,
  { cluster, position }: ClusterContext,
): boolean {
  const prevPhoneme = lastItem(cluster);

  switch (position) {
  case "onset":
    return checkOnsetSonority(p, rt, cluster, prevPhoneme);
  case "coda":
    return checkCodaSonority(p, rt, prevPhoneme);
  case "nucleus":
    return true;
  default:
    return false;
  }
}

function checkOnsetSonority(
  currPhoneme: Phoneme,
  rt: ClusterBuildingRuntime,
  cluster: Phoneme[],
  prevPhoneme: Phoneme | undefined,
): boolean {
  if (cluster.length === 0) return true;

  const isSClusterException =
    cluster.length === 1 &&
    cluster[0].sound === "s" &&
    (currPhoneme.sound === "t" ||
      currPhoneme.sound === "p" ||
      currPhoneme.sound === "k");

  if (isSClusterException) return true;

  if (currPhoneme.placeOfArticulation === prevPhoneme?.placeOfArticulation)
    return false;

  const lastPhonemeWasAStop = prevPhoneme?.mannerOfArticulation === "stop";
  const canFollowAStop = lastPhonemeWasAStop
    ? currPhoneme.mannerOfArticulation === "glide" ||
      currPhoneme.mannerOfArticulation === "liquid"
    : false;

  return lastPhonemeWasAStop
    ? canFollowAStop
    : getSonority(rt, currPhoneme) > getSonority(rt, prevPhoneme!);
}

function checkCodaSonority(
  currPhoneme: Phoneme,
  rt: ClusterBuildingRuntime,
  prevPhoneme: Phoneme | undefined,
): boolean {
  if (!prevPhoneme) return true;

  const prevSonority = getSonority(rt, prevPhoneme);
  const currSonority = getSonority(rt, currPhoneme);

  const prevManner = prevPhoneme.mannerOfArticulation;
  const currManner = currPhoneme.mannerOfArticulation;

  const isEqualSonorityException =
    (prevManner == "fricative" && currManner == "fricative") ||
    (prevManner == "stop" && currManner == "stop");

  const isReversedSonorityException =
    (prevManner == "stop" && currManner == "fricative") ||
    (prevManner == "stop" && currManner == "sibilant") ||
    (prevManner == "nasal" && currManner === "sibilant");

  return (
    isEqualSonorityException ||
    isReversedSonorityException ||
    currSonority < prevSonority
  );
}

// ---------------------------------------------------------------------------
// Phoneme selection
// ---------------------------------------------------------------------------

export function selectPhoneme(
  validCandidates: Phoneme[],
  context: ClusterContext,
  rt?: ClusterBuildingRuntime,
): Phoneme | null {
  const { position, isStartOfWord, isEndOfWord, rand, clusterSounds } = context;
  const isMedialCoda = position === "coda" && !isEndOfWord;
  const firstOnsetWeights = clusterSounds.length === 0 ? context.firstOnsetWeights : undefined;
  const repetition = clusterSounds.length === 0 ? context.repetitionPenalty : undefined;
  const repeatedNucleus = position === "nucleus" ? repetition : undefined;

  let weightMap: Map<string, number> | undefined;
  if (
    rt &&
    (clusterSounds.length > 0 || context.maxLength >= 2) &&
    rt.clusterWeights
  ) {
    const weightsForPosition =
      position === "onset" ? rt.clusterWeights.onset : rt.clusterWeights.coda;
    if (weightsForPosition) {
      weightMap = getClusterWeightMap(weightsForPosition, isEndOfWord);
    }
  }

  const applyGlide =
    position === "onset" &&
    context.followingOpenNucleus &&
    clusterSounds.length === 0;
  const glideMultiplier = applyGlide
    ? rt
      ? getPostVowelGlideMultiplier(rt)
      : DEFAULT_POST_VOWEL_GLIDE_MULTIPLIER
    : 1;

  const weightedCandidates: [Phoneme, number][] = new Array(
    validCandidates.length,
  );
  for (let i = 0; i < validCandidates.length; i++) {
    const p = validCandidates[i];
    const positionWeight = p[position] ?? 0;
    const explicitNucleusWeight =
      position === "nucleus" && context.nucleusWordEdges
        ? nucleusWordPositionWeight(p, context.nucleusWordEdges)
        : undefined;
    const wordPositionModifier =
      explicitNucleusWeight ??
      ((isStartOfWord && p.startWord) ||
        (isEndOfWord && p.endWord) ||
        p.midWord ||
        1);

    let baseWeight = positionWeight * wordPositionModifier;
    if (isMedialCoda) baseWeight *= p.medialCodaMultiplier ?? 1;
    if (firstOnsetWeights) baseWeight *= firstOnsetWeights.get(p.sound) ?? 1;

    if (weightMap) {
      const multiplier = findClusterWeightMultiplier(
        clusterSounds,
        p.sound,
        weightMap,
      );
      if (multiplier !== NO_CLUSTER_WEIGHT) {
        baseWeight *= multiplier;
      }
    }

    if (applyGlide && (p.sound === "j" || p.sound === "w")) {
      baseWeight *= glideMultiplier;
    }

    if (p.sound === repeatedNucleus?.sound) {
      baseWeight *= repeatedNucleus.multiplier;
    }

    weightedCandidates[i] = [p, baseWeight];
  }

  const options = position === "coda" && repetition
    ? weightMatchingCoda(weightedCandidates, (phoneme) => phoneme.sound, repetition, rt?.preservedCodaInitials)
    : weightedCandidates;
  return getWeightedOption(options, rand);
}

function shouldStopClusterGrowth(
  context: ClusterContext,
  rt: ClusterBuildingRuntime,
): boolean {
  const { position, cluster } = context;

  if (rt.clusterLimits) {
    const cl = rt.clusterLimits;
    if (position === "onset" && cluster.length >= cl.maxOnset) return true;
    if (position === "coda") {
      const effectiveMax =
        rt.codaAppendantSet &&
        cluster.length > 0 &&
        rt.codaAppendantSet.has(cluster[cluster.length - 1].sound)
          ? cl.maxCoda + 1
          : cl.maxCoda;
      if (cluster.length >= effectiveMax) return true;
    }
  }

  if (position === "onset" && rt.attestedOnsetSet && cluster.length >= 2) {
    const key = context.clusterSounds.join("|");
    if (rt.attestedOnsetSet.has(key)) {
      const hasLonger = rt.attestedOnsetPrefixSet?.has(key) ?? false;
      if (!hasLonger) return true;
    }
  }

  if (position === "coda" && rt.attestedCodaSet && cluster.length >= 2) {
    const key = context.clusterSounds.join("|");
    if (rt.attestedCodaSet.has(key)) {
      const hasLonger = rt.attestedCodaPrefixSet?.has(key) ?? false;
      if (!hasLonger) return true;
    }
  }

  return false;
}
