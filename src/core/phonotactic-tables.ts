/**
 * Phonotactic lookup tables built from a generator's phonology section and
 * shared between the root engine, pipeline, and morphology checks. Generators
 * with equal settings share one set, so nothing may write to them.
 */
import {
  expandClusterConstraintBans,
  type BySyllablePosition,
  type ClusterConstraint,
  type ClusterLimits,
  type CodaConstraints,
  type ConsonantRules,
  type MedialOnsetDrop,
  type SonorityConstraints,
  type SonorityHierarchy,
  type SyllableStructureRules,
  type VowelHarmonyRules,
} from "../config/language.js";
import type { Phoneme } from "../types.js";
import { inventorySonorityLevels } from "../utils/sonority.js";
import type { NucleusRepairPolicy } from "./nucleus-repair.js";
import { buildRootRimePolicy } from "./rime-compatibility.js";
import { buildVowelHarmony, type VowelHarmony } from "./vowel-harmony.js";

/** Comma-joined cluster key (e.g. `"b,s"`). */
export type ClusterKey = string;

export interface RootPhonotactics {
  phonemes: Phoneme[];
  phonemeMaps: BySyllablePosition<Map<string, Phoneme[]>>;
  sonorityHierarchy: SonorityHierarchy;
  invalidClusters: { onset: string[]; coda: string[]; boundary: string[] };
  syllableStructure: SyllableStructureRules;
  clusterLimits?: ClusterLimits;
  consonantRules?: ConsonantRules;
  vowelHarmony?: VowelHarmonyRules;
  sonorityConstraints?: SonorityConstraints;
  codaConstraints?: CodaConstraints;
  clusterConstraint?: ClusterConstraint;
  checkedVowels?: readonly string[];
  medialOnsetDrops?: readonly MedialOnsetDrop[];
  bannedWordFinalCodas?: readonly (readonly string[])[];
  attestedRimes?: ReadonlySet<string>;
}

export interface PhonotacticTables {
  sonorityHierarchy: SonorityHierarchy;
  /** `clusterLimits` when set, otherwise `syllableStructure`. */
  maxOnsetLength: number;
  maxCodaLength: number;
  maxNucleusLength: number;
  codaConstraints?: CodaConstraints;
  sonorityLevels: Map<Phoneme, number>;
  phonemeBySound: ReadonlyMap<string, Phoneme>;
  positionPhonemes: { onset: Phoneme[]; coda: Phoneme[]; nucleus: Phoneme[] };
  invalidBoundary?: RegExp | null;
  invalidClusterRegexes: {
    onset: RegExp | null;
    coda: RegExp | null;
    nucleus: RegExp | null;
  };
  allowedFinalSet?: Set<string>;
  bannedCodaSet?: Set<string>;
  bannedWordFinalCodas?: ReadonlySet<ClusterKey>;
  rimePolicy: Pick<NucleusRepairPolicy, "rimes" | "checkedVowels" | "attestedRimes">;
  clusterLimits?: ClusterLimits;
  codaAppendantSet?: Set<string>;
  attestedOnsetSet?: Set<string>;
  attestedCodaSet?: Set<string>;
  attestedOnsetPrefixSet?: Set<string>;
  attestedCodaPrefixSet?: Set<string>;
  bannedSet?: Set<string>;
  clusterRepair?: "drop-coda" | "drop-onset";
  consonantRules?: ConsonantRules;
  vowelHarmony?: VowelHarmony;
  sonorityConstraints?: SonorityConstraints;
  medialOnsetDrops?: readonly MedialOnsetDrop[];
  sonorityBySound: Map<string, number>;
}

export function buildPrefixSet(clusters: string[][]): Set<string> {
  const set = new Set<string>();
  for (const parts of clusters) {
    for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join("|"));
  }
  return set;
}

export function clusterKey(sounds: readonly string[]): ClusterKey {
  return sounds.join(",");
}

export function matchesClusterBan(
  clusterSounds: readonly string[],
  sound: string,
  bans: ReadonlySet<ClusterKey> | undefined,
): boolean {
  if (!bans || clusterSounds.length === 0) return false;
  const len = clusterSounds.length;
  for (let i = 0; i <= len; i++) {
    let suffix = "";
    for (let j = i; j < len; j++) {
      if (suffix) suffix += ",";
      suffix += clusterSounds[j];
    }
    if (suffix) suffix += ",";
    suffix += sound;
    if (bans.has(suffix)) return true;
  }
  return false;
}

export function isHardBannedCluster(
  phones: readonly string[],
  bans: ReadonlySet<ClusterKey> | undefined,
): boolean {
  if (!bans || phones.length === 0) return false;
  if (phones.length === 1) return bans.has(phones[0]!);
  for (let i = 1; i < phones.length; i++) {
    if (matchesClusterBan(phones.slice(0, i), phones[i]!, bans)) return true;
  }
  return false;
}

/** The cluster bans that apply at a position. Only word-final codas have any. */
export function clusterBansAt(
  tables: Pick<PhonotacticTables, "bannedWordFinalCodas">,
  position: "onset" | "coda" | "nucleus",
  isEndOfWord: boolean,
): ReadonlySet<ClusterKey> | undefined {
  return position === "coda" && isEndOfWord ? tables.bannedWordFinalCodas : undefined;
}

function makeClusterRegex(patterns: string[]): RegExp | null {
  return patterns.length > 0 ? new RegExp(patterns.join("|"), "i") : null;
}

export function buildPhonotacticTables(phonotactics: RootPhonotactics): PhonotacticTables {
  const { clusterLimits: cl, codaConstraints, phonemeMaps } = phonotactics;
  const sonorityLevels = inventorySonorityLevels(phonotactics.phonemes, phonotactics.sonorityHierarchy);
  const sonorityBySound = new Map<string, number>();
  const phonemeBySound = new Map<string, Phoneme>();
  for (const [phoneme, level] of sonorityLevels) {
    sonorityBySound.set(phoneme.sound, level);
    phonemeBySound.set(phoneme.sound, phoneme);
  }
  const invalidBoundary = makeClusterRegex(phonotactics.invalidClusters.boundary);
  const bannedPairs = expandClusterConstraintBans(phonotactics);
  const { syllableStructure, bannedWordFinalCodas } = phonotactics;
  return {
    sonorityHierarchy: phonotactics.sonorityHierarchy,
    maxOnsetLength: cl?.maxOnset ?? syllableStructure.maxOnsetLength,
    maxCodaLength: cl?.maxCoda ?? syllableStructure.maxCodaLength,
    maxNucleusLength: syllableStructure.maxNucleusLength,
    codaConstraints,
    sonorityLevels,
    phonemeBySound,
    positionPhonemes: {
      onset: Array.from(phonemeMaps.onset.values()).flat(),
      coda: Array.from(phonemeMaps.coda.values()).flat(),
      nucleus: Array.from(phonemeMaps.nucleus.values()).flat(),
    },
    invalidBoundary,
    invalidClusterRegexes: {
      onset: makeClusterRegex(phonotactics.invalidClusters.onset),
      coda: makeClusterRegex(phonotactics.invalidClusters.coda),
      nucleus: invalidBoundary,
    },
    rimePolicy: {
      rimes: buildRootRimePolicy(codaConstraints),
      checkedVowels: phonotactics.checkedVowels,
      attestedRimes: phonotactics.attestedRimes,
    },
    allowedFinalSet: codaConstraints?.allowedFinal ? new Set(codaConstraints.allowedFinal) : undefined,
    bannedCodaSet: codaConstraints?.bannedCodas ? new Set(codaConstraints.bannedCodas) : undefined,
    bannedWordFinalCodas: bannedWordFinalCodas?.length ? new Set(bannedWordFinalCodas.map(clusterKey)) : undefined,
    clusterLimits: cl,
    codaAppendantSet: cl?.codaAppendants ? new Set(cl.codaAppendants) : undefined,
    attestedOnsetSet: cl?.attestedOnsets ? new Set(cl.attestedOnsets.map((a) => a.join("|"))) : undefined,
    attestedCodaSet: cl?.attestedCodas ? new Set(cl.attestedCodas.map((a) => a.join("|"))) : undefined,
    attestedOnsetPrefixSet: cl?.attestedOnsets ? buildPrefixSet(cl.attestedOnsets) : undefined,
    attestedCodaPrefixSet: cl?.attestedCodas ? buildPrefixSet(cl.attestedCodas) : undefined,
    bannedSet: bannedPairs.length > 0 ? new Set(bannedPairs.map(([a, b]) => `${a}|${b}`)) : undefined,
    clusterRepair: phonotactics.clusterConstraint?.repair,
    consonantRules: phonotactics.consonantRules,
    vowelHarmony: buildVowelHarmony(phonotactics.vowelHarmony),
    sonorityConstraints: phonotactics.sonorityConstraints,
    medialOnsetDrops: phonotactics.medialOnsetDrops,
    sonorityBySound,
  };
}

export function resolveWeightedPhonemes(
  pairs: readonly (readonly [string, number])[],
  phonemeBySound: ReadonlyMap<string, Phoneme>,
): [Phoneme, number][] {
  const options: [Phoneme, number][] = [];
  for (const [sound, weight] of pairs) {
    const phoneme = phonemeBySound.get(sound);
    if (phoneme && weight > 0) options.push([phoneme, weight]);
  }
  return options;
}
