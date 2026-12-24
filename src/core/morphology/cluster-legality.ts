import {
  getPhonemePositionWeight,
  type ClusterContext,
  type Phoneme,
} from "../../types.js";
import { isStop } from "../../utils/phonemes.js";
import { codaShapeRejection } from "../coda-shape.js";
import { isSonorityExempt } from "../junction.js";
import {
  clusterBansAt,
  matchesClusterBan,
  type PhonotacticTables,
} from "../phonotactic-tables.js";
import type { CodaExtensionRejectionReason } from "../trace.js";

/** The shared tables that classify a cluster candidate. */
export type ClusterLegalityRuntime = Pick<
  PhonotacticTables,
  | "sonorityLevels"
  | "sonorityConstraints"
  | "invalidClusterRegexes"
  | "clusterLimits"
  | "codaConstraints"
  | "codaAppendantSet"
  | "bannedCodaSet"
  | "attestedOnsetSet"
  | "attestedOnsetPrefixSet"
  | "attestedCodaSet"
  | "attestedCodaPrefixSet"
  | "bannedWordFinalCodas"
>;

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
      rt.codaConstraints,
    );
    if (shapeReason) return shapeReason;
  }

  if (context.position === "coda" && rt.bannedCodaSet?.has(sound)) {
    return "banned-coda";
  }

  if (
    matchesClusterBan(
      clusterSounds,
      sound,
      clusterBansAt(rt, context.position, context.isEndOfWord),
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

  if (cluster.length === 1 && isSonorityExempt(cluster[0], rt) && isStop(currPhoneme) && !currPhoneme.voiced) return true;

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
