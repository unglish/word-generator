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
   */
  bannedWordFinalCodas?: ReadonlySet<ClusterKey>;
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

/** Comma-join phoneme sounds into a clusterWeights-style key. */
export function clusterKey(sounds: readonly string[]): ClusterKey {
  return sounds.join(",");
}

/**
 * Whether adding `sound` after `clusterSounds` forms a banned word-final coda.
 * Uses the same suffix walk as cluster-weight lookup so multi-phone bans match.
 */
export function isBannedWordFinalCoda(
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

/** Compile `config.bannedWordFinalCodas` into the runtime set. */
export function buildBannedWordFinalCodas(
  config: Pick<LanguageConfig, "bannedWordFinalCodas">,
): Set<ClusterKey> | undefined {
  const rows = config.bannedWordFinalCodas;
  if (!rows || rows.length === 0) return undefined;
  return new Set(rows.map((parts) => clusterKey(parts)));
}
