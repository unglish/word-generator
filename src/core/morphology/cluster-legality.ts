import {
  getPhonemePositionWeight,
  type ClusterContext,
  type Phoneme,
} from "../../types.js";
import type { ClusterLimits, LanguageConfig } from "../../config/language.js";
import { codaShapeRejection } from "../coda-shape.js";
import {
  hardAllowanceSetFor,
  hardBanSetFor,
  matchesClusterBan,
  type ClusterHardBans,
  type ClusterKey,
} from "../phonotactic-tables.js";
import type { CodaExtensionRejectionReason } from "../trace.js";

/** Runtime fields needed to reuse production cluster classification. */
export interface ClusterLegalityRuntime {
  config: Pick<LanguageConfig, "codaConstraints">;
  sonorityLevels: Map<Phoneme, number>;
  invalidClusterRegexes: Record<"onset" | "coda" | "nucleus", RegExp | null>;
  clusterLimits?: ClusterLimits;
  codaAppendantSet?: Set<string>;
  bannedCodaSet?: Set<string>;
  bannedNucleusCodaMap?: Map<string, Set<string>>;
  attestedOnsetSet?: Set<string>;
  attestedOnsetPrefixSet?: Set<string>;
  attestedCodaSet?: Set<string>;
  attestedCodaPrefixSet?: Set<string>;
  /** Word-final coda hard bans (subset of hardBannedClusters.codaFinal). */
  bannedWordFinalCodas?: ReadonlySet<ClusterKey>;
  /** Derived hard bans; morphology does not read engine cluster weights. */
  hardBannedClusters?: ClusterHardBans;
}

function getSonority(rt: ClusterLegalityRuntime, phoneme: Phoneme): number {
  return rt.sonorityLevels.get(phoneme) ?? 0;
}

/**
 * Production-equivalent cluster candidate rejection for morphophonemic proposals.
 * Kept in morphology so generate.ts's hot path stays untouched.
 */
export function clusterCandidateRejection(
  p: Phoneme,
  rt: ClusterLegalityRuntime,
  context: ClusterContext,
): CodaExtensionRejectionReason | undefined {
  const sound = p.sound;
  const { clusterSounds } = context;

  if (context.ignoreSet.has(sound)) return "excluded";
  if (clusterSounds[clusterSounds.length - 1] === sound) return "repetition";
  // Attested coda continuations may repeat a non-adjacent segment (e.g. /sts/).
  if (
    clusterSounds.includes(sound) &&
    !(context.position === "coda" && rt.attestedCodaSet)
  ) {
    return "repetition";
  }
  if (!isValidPosition(p, context)) return "position";
  if (context.position === "coda") {
    const shapeReason = codaShapeRejection(
      context.cluster,
      p,
      rt.clusterLimits,
      rt.codaAppendantSet,
      rt.config.codaConstraints,
    );
    if (shapeReason) return shapeReason;
  }

  if (context.position === "coda" && rt.bannedCodaSet?.has(sound)) {
    return "banned-coda";
  }

  if (
    context.position === "coda" &&
    context.nucleus &&
    rt.bannedNucleusCodaMap
  ) {
    for (const nuc of context.nucleus) {
      const bannedCodas = rt.bannedNucleusCodaMap.get(nuc.sound);
      if (bannedCodas?.has(sound)) return "nucleus-coda";
    }
  }

  if (
    matchesClusterBan(
      clusterSounds,
      sound,
      hardBanSetFor(rt.hardBannedClusters, context.position, context.isEndOfWord)
        ?? (context.position === "coda" && context.isEndOfWord
          ? rt.bannedWordFinalCodas
          : undefined),
      hardAllowanceSetFor(rt.hardBannedClusters, context.position, context.isEndOfWord),
    )
  ) {
    return "cluster-weight";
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
    return rt.attestedCodaSet.has(key) || rt.attestedCodaPrefixSet?.has(key)
      ? undefined
      : "attestation";
  }

  if (!checkSonority(p, rt, context)) return "sonority";

  const regex = rt.invalidClusterRegexes[context.position];
  if (regex) {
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
  { position, isStartOfWord, isEndOfWord }: ClusterContext,
): boolean {
  const positionWeight = getPhonemePositionWeight(p, position);
  return (
    (positionWeight === undefined || positionWeight > 0) &&
    (!isStartOfWord || p.startWord === undefined || p.startWord > 0) &&
    (!isEndOfWord || p.endWord === undefined || p.endWord > 0)
  );
}

function checkSonority(
  p: Phoneme,
  rt: ClusterLegalityRuntime,
  { cluster, position }: ClusterContext,
): boolean {
  const prevPhoneme = cluster[cluster.length - 1];

  switch (position) {
  case "onset":
    return checkOnsetSonority(p, rt, cluster, prevPhoneme);
  case "coda":
    return checkCodaSonority(p, rt, prevPhoneme);
  case "nucleus":
    return true;
  default: {
    const _exhaustive: never = position;
    void _exhaustive;
    return false;
  }
  }
}

function checkOnsetSonority(
  currPhoneme: Phoneme,
  rt: ClusterLegalityRuntime,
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
  rt: ClusterLegalityRuntime,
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
