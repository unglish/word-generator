/**
 * Shared cluster legality checks used by the fitted root engine,
 * root-final coda checks, and corpus syllabification reference.
 */
import { getPhonemePositionWeight, type ClusterContext, type Phoneme } from "../types.js";
import { codaShapeRejection } from "./coda-shape.js";
import { isSonorityExempt } from "./junction.js";
import { isNucleusCodaPairAllowed } from "./rime-compatibility.js";
import type { CodaExtensionRejectionReason } from "./trace.js";
import { isStop } from "../utils/phonemes.js";
import {
  clusterBansAt,
  matchesClusterBan,
  type PhonotacticTables,
} from "./phonotactic-tables.js";

export type ClusterBuildingRuntime = PhonotacticTables;

function lastItem<T>(items: readonly T[]): T | undefined {
  return items.length > 0 ? items[items.length - 1] : undefined;
}

type ClusterSonority = Pick<PhonotacticTables, "sonorityLevels" | "sonorityConstraints" | "consonantRules">;

export function rejectClusterRepetition(
  rt: Pick<PhonotacticTables, "consonantRules" | "attestedCodaSet">,
  { position, clusterSounds }: ClusterContext,
  sound: string,
  extension: boolean,
): boolean {
  if (!rt.consonantRules?.avoidClusterRepetition) return false;
  if (lastItem(clusterSounds) === sound) return true;
  // Attested coda continuations may repeat a non-adjacent segment.
  return clusterSounds.includes(sound) && !(extension && position === "coda" && rt.attestedCodaSet);
}

function getSonority(rt: ClusterSonority, phoneme: Phoneme): number {
  return rt.sonorityLevels.get(phoneme) ?? 0;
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
  if (rejectClusterRepetition(rt, context, sound, check === "extension")) return "repetition";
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

  if (context.position === "coda" && rt.bannedCodaSet?.has(sound)) return "banned-coda";

  if (context.position === "coda" && context.nucleus) {
    for (const nuc of context.nucleus) {
      if (!isNucleusCodaPairAllowed(nuc.sound, sound, clusterSounds.length, rt.rimePolicy.rimes)) {
        return "nucleus-coda";
      }
    }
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

  if (context.position === "onset" && rt.attestedOnsetSet && clusterSounds.length > 0) {
    const key = clusterSounds.join("|") + "|" + sound;
    return rt.attestedOnsetSet.has(key) || rt.attestedOnsetPrefixSet?.has(key) ? undefined : "attestation";
  }

  if (context.position === "coda" && rt.attestedCodaSet && clusterSounds.length > 0) {
    const key = clusterSounds.join("|") + "|" + sound;
    if (!rt.attestedCodaSet.has(key) && !rt.attestedCodaPrefixSet?.has(key)) return "attestation";
    if (check !== "audited") return undefined;
  }

  if (!checkSonority(p, rt, context)) return "sonority";

  const regex = rt.invalidClusterRegexes[context.position];
  if (regex) {
    let potentialCluster = "";
    for (let i = 0; i < clusterSounds.length; i++) potentialCluster += clusterSounds[i];
    potentialCluster += sound;
    if (regex.test(potentialCluster)) return "pattern";
  }

  return undefined;
}

function isValidPosition(p: Phoneme, context: ClusterContext): boolean {
  const { position, isStartOfWord, isEndOfWord } = context;
  const positionWeight = getPhonemePositionWeight(p, position);
  return (
    (positionWeight === undefined || positionWeight > 0)
    && (!isStartOfWord || p.startWord === undefined || p.startWord > 0)
    && (!isEndOfWord || p.endWord === undefined || p.endWord > 0)
  );
}

export function checkSonority(p: Phoneme, rt: ClusterSonority, { cluster, position }: ClusterContext): boolean {
  const prevPhoneme = lastItem(cluster);
  if (position === "onset") return !rt.consonantRules?.onsetSonority || checkOnsetSonority(p, rt, cluster, prevPhoneme);
  if (position === "coda") return !rt.consonantRules?.codaSonority || checkCodaSonority(p, rt, prevPhoneme);
  return position === "nucleus";
}

function checkOnsetSonority(
  currPhoneme: Phoneme,
  rt: ClusterSonority,
  cluster: Phoneme[],
  prevPhoneme: Phoneme | undefined,
): boolean {
  if (cluster.length === 0) return true;
  if (cluster.length === 1 && isSonorityExempt(cluster[0], rt) && isStop(currPhoneme) && !currPhoneme.voiced) return true;
  if (currPhoneme.placeOfArticulation === prevPhoneme?.placeOfArticulation) return false;
  if (prevPhoneme?.mannerOfArticulation === "stop") {
    return currPhoneme.mannerOfArticulation === "glide" || currPhoneme.mannerOfArticulation === "liquid";
  }
  return getSonority(rt, currPhoneme) > getSonority(rt, prevPhoneme!);
}

function checkCodaSonority(
  currPhoneme: Phoneme,
  rt: ClusterSonority,
  prevPhoneme: Phoneme | undefined,
): boolean {
  if (!prevPhoneme) return true;
  const prevManner = prevPhoneme.mannerOfArticulation;
  const currManner = currPhoneme.mannerOfArticulation;
  const isEqualSonorityException =
    (prevManner === "fricative" && currManner === "fricative")
    || (prevManner === "stop" && currManner === "stop");
  const isReversedSonorityException =
    (prevManner === "stop" && currManner === "fricative")
    || (prevManner === "stop" && currManner === "sibilant")
    || (prevManner === "nasal" && currManner === "sibilant");
  return isEqualSonorityException || isReversedSonorityException || getSonority(rt, currPhoneme) < getSonority(rt, prevPhoneme);
}
