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

/**
 * Hard-banned cluster keys by slot, plus non-ban configured keys so longest
 * match can prefer an explicit allowance (e.g. /str/ weight 50) over a shorter
 * ban (e.g. /tr/ weight 0). Morphology reads these instead of raw weights.
 */
export interface ClusterHardBans {
  onset: ReadonlySet<ClusterKey>;
  codaFinal: ReadonlySet<ClusterKey>;
  codaNonFinal: ReadonlySet<ClusterKey>;
  onsetAllowances: ReadonlySet<ClusterKey>;
  codaFinalAllowances: ReadonlySet<ClusterKey>;
  codaNonFinalAllowances: ReadonlySet<ClusterKey>;
}

/** Weights at or below this are hard bans, matching pre-S2 selection. */
export const CLUSTER_WEIGHT_BAN_THRESHOLD = 0.01;

/** Comma-join phoneme sounds into a clusterWeights-style key. */
export function clusterKey(sounds: readonly string[]): ClusterKey {
  return sounds.join(",");
}

/**
 * Whether adding `sound` after `clusterSounds` is hard-banned under
 * longest-match cluster rules (same suffix order as weight lookup: longest
 * key first). On the same key, an explicit ban wins over a positive weight
 * allowance; a longer allowance still overrides a shorter ban.
 */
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

/** @deprecated Prefer {@link matchesClusterBan}. */
export function isBannedWordFinalCoda(
  clusterSounds: readonly string[],
  sound: string,
  bans: ReadonlySet<ClusterKey> | undefined,
  allowances?: ReadonlySet<ClusterKey>,
): boolean {
  return matchesClusterBan(clusterSounds, sound, bans, allowances);
}

/**
 * Whether a fully drawn cluster is hard-banned under the same longest-match
 * / equal-key precedence as incremental {@link matchesClusterBan} checks.
 *
 * Walks every progressive extension (the path an incremental selector would
 * take), so a banned prefix such as `/st/` also rejects `/str/`. A longer
 * allowance still overrides a shorter ban on the step that completes that
 * longer key. Single-phone clusters consult the ban set directly (the
 * incremental helper requires a non-empty prefix).
 */
export function isHardBannedCluster(
  phones: readonly string[],
  bans: ReadonlySet<ClusterKey> | undefined,
  allowances?: ReadonlySet<ClusterKey>,
): boolean {
  if (!bans || bans.size === 0 || phones.length === 0) return false;
  if (phones.length === 1) {
    return bans.has(phones[0]!);
  }
  for (let i = 1; i < phones.length; i++) {
    if (matchesClusterBan(phones.slice(0, i), phones[i]!, bans, allowances)) {
      return true;
    }
  }
  return false;
}

function collectWeightKeys(
  weights: Record<string, number> | undefined,
  bans: Set<ClusterKey>,
  allowances: Set<ClusterKey>,
): void {
  if (!weights) return;
  for (const [key, weight] of Object.entries(weights)) {
    if (weight < CLUSTER_WEIGHT_BAN_THRESHOLD) {
      bans.add(key);
      allowances.delete(key);
    } else if (!bans.has(key)) {
      // Explicit bans already in `bans` win over a positive weight for the
      // same cluster; do not record them as allowances.
      allowances.add(key);
    }
  }
}

/**
 * Build hard-ban and allowance sets from the explicit word-final list plus
 * every configured cluster weight. Custom zeros stay banned; longer positive
 * weights remain visible so longest-match can override a shorter ban. When
 * the same cluster is both banned and positively weighted, the ban wins.
 */
export function buildClusterHardBans(
  config: Pick<LanguageConfig, "bannedWordFinalCodas" | "clusterWeights">,
): ClusterHardBans {
  const onset = new Set<ClusterKey>();
  const codaFinal = new Set<ClusterKey>();
  const codaNonFinal = new Set<ClusterKey>();
  const onsetAllowances = new Set<ClusterKey>();
  const codaFinalAllowances = new Set<ClusterKey>();
  const codaNonFinalAllowances = new Set<ClusterKey>();

  for (const parts of config.bannedWordFinalCodas ?? []) {
    codaFinal.add(clusterKey(parts));
  }

  const weights = config.clusterWeights;
  collectWeightKeys(weights?.onset, onset, onsetAllowances);
  const coda = weights?.coda;
  if (coda) {
    const positioned =
      typeof coda === "object" && ("final" in coda || "nonFinal" in coda)
        ? (coda as { final?: Record<string, number>; nonFinal?: Record<string, number> })
        : undefined;
    if (positioned) {
      collectWeightKeys(positioned.final, codaFinal, codaFinalAllowances);
      collectWeightKeys(positioned.nonFinal, codaNonFinal, codaNonFinalAllowances);
    } else {
      collectWeightKeys(coda as Record<string, number>, codaFinal, codaFinalAllowances);
      collectWeightKeys(coda as Record<string, number>, codaNonFinal, codaNonFinalAllowances);
    }
  }

  return {
    onset,
    codaFinal,
    codaNonFinal,
    onsetAllowances,
    codaFinalAllowances,
    codaNonFinalAllowances,
  };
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

/** Allowance set for this cluster slot (longest-match overrides). */
export function hardAllowanceSetFor(
  bans: ClusterHardBans | undefined,
  position: "onset" | "coda" | "nucleus",
  isEndOfWord: boolean,
): ReadonlySet<ClusterKey> | undefined {
  if (!bans || position === "nucleus") return undefined;
  if (position === "onset") return bans.onsetAllowances;
  return isEndOfWord ? bans.codaFinalAllowances : bans.codaNonFinalAllowances;
}
