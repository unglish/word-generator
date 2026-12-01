/**
 * Variety-shared phonotactic tables (#555 S2 / X1 D1).
 *
 * Repairs and morphology read these; engine-private data (legacy cluster
 * weights, glide multiplier, root-final coda tables) stays out.
 */
import type { ClusterLimits, LanguageConfig, SonorityConstraints } from "../config/language.js";
import type { Phoneme } from "../types.js";
import type { NucleusRepairPolicy } from "./nucleus-repair.js";

/** Comma-joined cluster key, matching `clusterWeights` suffix keys (e.g. `"b,s"`). */
export type ClusterKey = string;

/**
 * Tables built once from a variety's config. Legality is per variety, not per
 * engine: morphology and the repairs need the same answer under every engine.
 */
export interface PhonotacticTables {
  /** Transitional: helpers such as `adjustBoundary` still read weights through it. */
  config: LanguageConfig;
  sonorityLevels: Map<Phoneme, number>;
  positionPhonemes: { onset: Phoneme[]; coda: Phoneme[]; nucleus: Phoneme[] };
  invalidClusterRegexes: {
    onset: RegExp | null;
    coda: RegExp | null;
    /** Maps to config.invalidClusters.boundary. */
    nucleus: RegExp | null;
  };
  allowedFinalSet?: Set<string>;
  bannedCodaSet?: Set<string>;
  /**
   * Word-final coda clusters that are hard-banned. Formerly disguised as
   * `clusterWeights.coda.final` entries below 0.01 (English: /bs/, /bz/, /gs/, /gz/).
   * Also includes every configured cluster weight below 0.01 so custom zeros stay banned.
   */
  bannedWordFinalCodas?: ReadonlySet<ClusterKey>;
  /** Hard-banned onset / coda cluster keys (weight &lt; 0.01 or explicit list). */
  hardBannedClusters?: ClusterHardBans;
  nucleusRepair: Pick<NucleusRepairPolicy, "rimes" | "forbidOpenCheckedFinal">;
  clusterLimits?: ClusterLimits;
  codaAppendantSet?: Set<string>;
  attestedOnsetSet?: Set<string>;
  attestedCodaSet?: Set<string>;
  attestedOnsetPrefixSet?: Set<string>;
  attestedCodaPrefixSet?: Set<string>;
  /** Pre-resolved bridge phoneme options for vowel hiatus repair. */
  bridgePhonemeOptions: [Phoneme, number][];
  bannedSet?: Set<string>;
  clusterRepair?: "drop-coda" | "drop-onset";
  sonorityConstraints?: SonorityConstraints;
  sonorityExemptSet?: Set<string>;
  sonorityBySound: Map<string, number>;
}

/** Build a set of all proper prefixes for attested clusters (excludes the full key). */
export function buildPrefixSet(clusters: string[][]): Set<string> {
  const set = new Set<string>();
  for (const parts of clusters) {
    for (let i = 1; i < parts.length; i++) {
      set.add(parts.slice(0, i).join("|"));
    }
  }
  return set;
}

/** Hard-banned cluster keys by slot. Morphology reads these instead of weights. */
export interface ClusterHardBans {
  onset: ReadonlySet<ClusterKey>;
  codaFinal: ReadonlySet<ClusterKey>;
  codaNonFinal: ReadonlySet<ClusterKey>;
}

/** Weights at or below this are hard bans, matching pre-S2 selection. */
export const CLUSTER_WEIGHT_BAN_THRESHOLD = 0.01;

/** Comma-join phoneme sounds into a clusterWeights-style key. */
export function clusterKey(sounds: readonly string[]): ClusterKey {
  return sounds.join(",");
}

/**
 * Whether adding `sound` after `clusterSounds` matches a hard-ban key.
 * Uses the same suffix walk as cluster-weight lookup so multi-phone bans match.
 */
export function matchesClusterBan(
  clusterSounds: readonly string[],
  sound: string,
  bans: ReadonlySet<ClusterKey> | undefined,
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
  }
  return false;
}

/** @deprecated Prefer {@link matchesClusterBan}. */
export function isBannedWordFinalCoda(
  clusterSounds: readonly string[],
  sound: string,
  bans: ReadonlySet<ClusterKey> | undefined,
): boolean {
  return matchesClusterBan(clusterSounds, sound, bans);
}

function collectLowWeights(weights: Record<string, number> | undefined, into: Set<ClusterKey>): void {
  if (!weights) return;
  for (const [key, weight] of Object.entries(weights)) {
    if (weight < CLUSTER_WEIGHT_BAN_THRESHOLD) into.add(key);
  }
}

/**
 * Build hard-ban sets from the explicit word-final list plus every cluster
 * weight below {@link CLUSTER_WEIGHT_BAN_THRESHOLD}. Custom zeros stay banned
 * without morphology reading engine weights.
 */
export function buildClusterHardBans(
  config: Pick<LanguageConfig, "bannedWordFinalCodas" | "clusterWeights">,
): ClusterHardBans {
  const onset = new Set<ClusterKey>();
  const codaFinal = new Set<ClusterKey>();
  const codaNonFinal = new Set<ClusterKey>();

  for (const parts of config.bannedWordFinalCodas ?? []) {
    codaFinal.add(clusterKey(parts));
  }

  const weights = config.clusterWeights;
  collectLowWeights(weights?.onset, onset);
  const coda = weights?.coda;
  if (coda) {
    const positioned =
      typeof coda === "object" && ("final" in coda || "nonFinal" in coda)
        ? (coda as { final?: Record<string, number>; nonFinal?: Record<string, number> })
        : undefined;
    if (positioned) {
      collectLowWeights(positioned.final, codaFinal);
      collectLowWeights(positioned.nonFinal, codaNonFinal);
    } else {
      collectLowWeights(coda as Record<string, number>, codaFinal);
      collectLowWeights(coda as Record<string, number>, codaNonFinal);
    }
  }

  return { onset, codaFinal, codaNonFinal };
}

/** Compile `config.bannedWordFinalCodas` plus low final-coda weights into the runtime set. */
export function buildBannedWordFinalCodas(
  config: Pick<LanguageConfig, "bannedWordFinalCodas" | "clusterWeights">,
): Set<ClusterKey> | undefined {
  const bans = buildClusterHardBans(config).codaFinal;
  return bans.size > 0 ? new Set(bans) : undefined;
}

/** Ban set for this cluster slot. */
export function hardBanSetFor(
  bans: ClusterHardBans | undefined,
  position: "onset" | "coda" | "nucleus",
  isEndOfWord: boolean,
): ReadonlySet<ClusterKey> | undefined {
  if (!bans || position === "nucleus") return undefined;
  if (position === "onset") return bans.onset;
  return isEndOfWord ? bans.codaFinal : bans.codaNonFinal;
}
