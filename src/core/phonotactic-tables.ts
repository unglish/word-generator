/**
 * Phonotactic lookup tables built once per generator from its LanguageConfig
 * and shared between the root engine, pipeline, and morphology checks.
 */
import {
  expandClusterConstraintBans,
  type BySyllablePosition,
  type ClusterConstraint,
  type ClusterLimits,
  type CodaConstraints,
  type LanguageConfig,
  type SonorityConstraints,
  type SonorityHierarchy,
} from "../config/language.js";
import type { Phoneme } from "../types.js";
import { inventorySonorityLevels } from "../utils/sonority.js";
import type { NucleusRepairPolicy } from "./nucleus-repair.js";
import { buildRootRimePolicy } from "./rime-compatibility.js";

/** Comma-joined cluster key (e.g. `"b,s"`). */
export type ClusterKey = string;

export interface RootPhonotactics {
  phonemes: Phoneme[];
  phonemeMaps: BySyllablePosition<Map<string, Phoneme[]>>;
  sonorityHierarchy: SonorityHierarchy;
  invalidClusters: { onset: string[]; coda: string[]; boundary: string[] };
  maxOnsetLength: number;
  maxCodaLength: number;
  clusterLimits?: ClusterLimits;
  sonorityConstraints?: SonorityConstraints;
  codaConstraints?: CodaConstraints;
  clusterConstraint?: ClusterConstraint;
  forbidOpenCheckedFinal?: boolean;
  clusterBans: ClusterHardBans;
  attestedRimes?: ReadonlySet<string>;
}

export interface PhonotacticTables {
  sonorityHierarchy: SonorityHierarchy;
  maxOnsetLength: number;
  maxCodaLength: number;
  codaConstraints?: CodaConstraints;
  sonorityLevels: Map<Phoneme, number>;
  phonemeBySound: ReadonlyMap<string, Phoneme>;
  positionPhonemes: { onset: Phoneme[]; coda: Phoneme[]; nucleus: Phoneme[] };
  invalidClusterRegexes: {
    onset: RegExp | null;
    coda: RegExp | null;
    nucleus: RegExp | null;
  };
  allowedFinalSet?: Set<string>;
  bannedCodaSet?: Set<string>;
  bannedWordFinalCodas?: ReadonlySet<ClusterKey>;
  hardBannedClusters?: ClusterHardBans;
  rimePolicy: Pick<NucleusRepairPolicy, "rimes" | "forbidOpenCheckedFinal" | "attestedRimes">;
  clusterLimits?: ClusterLimits;
  codaAppendantSet?: Set<string>;
  attestedOnsetSet?: Set<string>;
  attestedCodaSet?: Set<string>;
  attestedOnsetPrefixSet?: Set<string>;
  attestedCodaPrefixSet?: Set<string>;
  bannedSet?: Set<string>;
  clusterRepair?: "drop-coda" | "drop-onset";
  sonorityConstraints?: SonorityConstraints;
  sonorityExemptSet?: Set<string>;
  sonorityBySound: Map<string, number>;
}

export function buildPrefixSet(clusters: string[][]): Set<string> {
  const set = new Set<string>();
  for (const parts of clusters) {
    for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join("|"));
  }
  return set;
}

export interface ClusterHardBans {
  onset: ReadonlySet<ClusterKey>;
  codaFinal: ReadonlySet<ClusterKey>;
  codaNonFinal: ReadonlySet<ClusterKey>;
  onsetAllowances: ReadonlySet<ClusterKey>;
  codaFinalAllowances: ReadonlySet<ClusterKey>;
  codaNonFinalAllowances: ReadonlySet<ClusterKey>;
}

export function clusterKey(sounds: readonly string[]): ClusterKey {
  return sounds.join(",");
}

export function matchesClusterBan(
  clusterSounds: readonly string[],
  sound: string,
  bans: ReadonlySet<ClusterKey> | undefined,
  allowances?: ReadonlySet<ClusterKey>,
): boolean {
  if (!bans || bans.size === 0 || clusterSounds.length === 0) return false;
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
    if (allowances?.has(suffix)) return false;
  }
  return false;
}

export function isHardBannedCluster(
  phones: readonly string[],
  bans: ReadonlySet<ClusterKey> | undefined,
  allowances?: ReadonlySet<ClusterKey>,
): boolean {
  if (!bans || bans.size === 0 || phones.length === 0) return false;
  if (phones.length === 1) return bans.has(phones[0]!);
  for (let i = 1; i < phones.length; i++) {
    if (matchesClusterBan(phones.slice(0, i), phones[i]!, bans, allowances)) return true;
  }
  return false;
}

const EMPTY_KEYS: ReadonlySet<ClusterKey> = new Set();

export function buildClusterHardBans(config: Pick<LanguageConfig, "bannedWordFinalCodas">): ClusterHardBans {
  const codaFinal = new Set<ClusterKey>();
  for (const parts of config.bannedWordFinalCodas ?? []) codaFinal.add(clusterKey(parts));
  return {
    onset: EMPTY_KEYS,
    codaFinal,
    codaNonFinal: EMPTY_KEYS,
    onsetAllowances: EMPTY_KEYS,
    codaFinalAllowances: EMPTY_KEYS,
    codaNonFinalAllowances: EMPTY_KEYS,
  };
}

export function buildBannedWordFinalCodas(
  config: Pick<LanguageConfig, "bannedWordFinalCodas">,
): Set<ClusterKey> | undefined {
  const bans = buildClusterHardBans(config).codaFinal;
  return bans.size > 0 ? new Set(bans) : undefined;
}

export function hardBanSetFor(
  bans: ClusterHardBans | undefined,
  position: "onset" | "coda" | "nucleus",
  isEndOfWord: boolean,
): ReadonlySet<ClusterKey> | undefined {
  if (!bans || position === "nucleus") return undefined;
  if (position === "onset") return bans.onset;
  return isEndOfWord ? bans.codaFinal : bans.codaNonFinal;
}

export function hardAllowanceSetFor(
  bans: ClusterHardBans | undefined,
  position: "onset" | "coda" | "nucleus",
  isEndOfWord: boolean,
): ReadonlySet<ClusterKey> | undefined {
  if (!bans || position === "nucleus") return undefined;
  if (position === "onset") return bans.onsetAllowances;
  return isEndOfWord ? bans.codaFinalAllowances : bans.codaNonFinalAllowances;
}

function makeClusterRegex(patterns: string[]): RegExp | null {
  return patterns.length > 0 ? new RegExp(patterns.join("|"), "i") : null;
}

export function buildPhonotacticTables(phonotactics: RootPhonotactics): PhonotacticTables {
  const { clusterLimits: cl, sonorityConstraints: sc, codaConstraints, phonemeMaps } = phonotactics;
  const sonorityLevels = inventorySonorityLevels(phonotactics.phonemes, phonotactics.sonorityHierarchy);
  const sonorityBySound = new Map<string, number>();
  const phonemeBySound = new Map<string, Phoneme>();
  for (const [phoneme, level] of sonorityLevels) {
    sonorityBySound.set(phoneme.sound, level);
    phonemeBySound.set(phoneme.sound, phoneme);
  }
  const bannedPairs = expandClusterConstraintBans(phonotactics);
  const codaFinalBans = phonotactics.clusterBans.codaFinal;
  return {
    sonorityHierarchy: phonotactics.sonorityHierarchy,
    maxOnsetLength: phonotactics.maxOnsetLength,
    maxCodaLength: phonotactics.maxCodaLength,
    codaConstraints,
    sonorityLevels,
    phonemeBySound,
    positionPhonemes: {
      onset: Array.from(phonemeMaps.onset.values()).flat(),
      coda: Array.from(phonemeMaps.coda.values()).flat(),
      nucleus: Array.from(phonemeMaps.nucleus.values()).flat(),
    },
    invalidClusterRegexes: {
      onset: makeClusterRegex(phonotactics.invalidClusters.onset),
      coda: makeClusterRegex(phonotactics.invalidClusters.coda),
      nucleus: makeClusterRegex(phonotactics.invalidClusters.boundary),
    },
    rimePolicy: {
      rimes: buildRootRimePolicy(codaConstraints),
      forbidOpenCheckedFinal: phonotactics.forbidOpenCheckedFinal === true,
      attestedRimes: phonotactics.attestedRimes,
    },
    allowedFinalSet: codaConstraints?.allowedFinal ? new Set(codaConstraints.allowedFinal) : undefined,
    bannedCodaSet: codaConstraints?.bannedCodas ? new Set(codaConstraints.bannedCodas) : undefined,
    bannedWordFinalCodas: codaFinalBans.size > 0 ? new Set(codaFinalBans) : undefined,
    hardBannedClusters: phonotactics.clusterBans,
    clusterLimits: cl,
    codaAppendantSet: cl?.codaAppendants ? new Set(cl.codaAppendants) : undefined,
    attestedOnsetSet: cl?.attestedOnsets ? new Set(cl.attestedOnsets.map((a) => a.join("|"))) : undefined,
    attestedCodaSet: cl?.attestedCodas ? new Set(cl.attestedCodas.map((a) => a.join("|"))) : undefined,
    attestedOnsetPrefixSet: cl?.attestedOnsets ? buildPrefixSet(cl.attestedOnsets) : undefined,
    attestedCodaPrefixSet: cl?.attestedCodas ? buildPrefixSet(cl.attestedCodas) : undefined,
    bannedSet: bannedPairs.length > 0 ? new Set(bannedPairs.map(([a, b]) => `${a}|${b}`)) : undefined,
    clusterRepair: phonotactics.clusterConstraint?.repair,
    sonorityConstraints: sc,
    sonorityExemptSet: sc?.exempt ? new Set(sc.exempt) : undefined,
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
