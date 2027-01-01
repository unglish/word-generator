import {
  getPhonemePositionWeight,
  type ClusterContext,
  type Phoneme,
} from "../../types.js";
import { checkSonority, rejectClusterRepetition } from "../cluster-building.js";
import { codaShapeRejection } from "../coda-shape.js";
import {
  clusterBansAt,
  matchesClusterBan,
  type PhonotacticTables,
} from "../phonotactic-tables.js";
import type { CodaExtensionRejectionReason } from "../trace.js";

/** The shared tables that classify a cluster candidate. */
export type ClusterLegalityRuntime = Pick<
  PhonotacticTables,
  | "consonantRules"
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
  if (rejectClusterRepetition(rt, context, sound, true)) return "repetition";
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
