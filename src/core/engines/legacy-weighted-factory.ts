/**
 * The legacy-weighted root engine, built from its own config and the shared
 * root phonology.
 *
 * The config speaks the legacy engine's vocabulary: per-position length
 * weights, cluster weight multipliers, extension chances and a hiatus policy.
 * It never receives the pipeline's language config.
 */
import type { ClusterWeights, HiatusPolicy } from "../../config/language.js";
import { defaultFallbackBridgeOnsets } from "../../config/language.js";
import {
  legacyWeightedEngine,
  type LegacyGenerationWeights,
  type LegacySelectionRuntime,
} from "../legacy-weighted.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import {
  rootRules,
  type RootEngine,
  type RootPhonology,
  type RootRules,
  type RootRulesConfig,
} from "../root-engine.js";

export { LEGACY_WEIGHTED_ENGINE_ID } from "../legacy-weighted.js";

/** The legacy-weighted root engine's own settings. Legality and stress come from the shared phonology. */
export interface LegacyWeightedConfig extends RootRulesConfig {
  /**
   * Onset/coda length weights for the shape planner, final-s and nasal+stop
   * extension chances, boundary drop chances, and audited root-final codas
   * (`codaLength.rootFinalByMode`).
   */
  generationWeights: LegacyGenerationWeights;
  /** Cluster weight multipliers used while selecting segments. */
  clusterWeights?: ClusterWeights;
  /**
   * Plan guard, post-vowel glide multiplier and hiatus bridge onsets.
   * Omitted: guard 98, multiplier 0.08 and the default bridges.
   */
  hiatusPolicy?: HiatusPolicy;
}

type WeightMap = Map<string, number>;

function weightMap(weights: Readonly<Record<string, number>>): WeightMap {
  return new Map(Object.entries(weights));
}

function buildClusterWeightMaps(
  weights: ClusterWeights | undefined,
): LegacySelectionRuntime["clusterWeights"] {
  if (!weights) return undefined;
  const coda = weights.coda;
  const positioned = coda && typeof coda === "object" && ("final" in coda || "nonFinal" in coda)
    ? coda as { final?: Record<string, number>; nonFinal?: Record<string, number> }
    : undefined;
  return {
    onset: weights.onset ? weightMap(weights.onset) : undefined,
    boundary: weights.boundary
      ? new Map(Object.entries(weights.boundary).map(([left, onsets]) => [left, weightMap(onsets)]))
      : undefined,
    coda: !coda
      ? undefined
      : positioned
        ? {
          final: positioned.final ? weightMap(positioned.final) : undefined,
          nonFinal: positioned.nonFinal ? weightMap(positioned.nonFinal) : undefined,
        }
        : weightMap(coda as Record<string, number>),
  };
}

/** Selection tables for a legacy config: shared legality plus legacy weights. */
export function buildLegacySelectionRuntime(
  config: LegacyWeightedConfig,
  phonology: RootPhonology,
): LegacySelectionRuntime {
  const bridges = config.hiatusPolicy?.fallbackBridgeOnsets ?? defaultFallbackBridgeOnsets();
  return {
    ...phonology.tables,
    generationWeights: config.generationWeights,
    bridgePhonemeOptions: resolveWeightedPhonemes(bridges, phonology.tables.phonemeBySound),
    preservedCodaInitials: config.rootRepetition?.preserveCodaInitials
      ? new Set(config.rootRepetition.preserveCodaInitials)
      : undefined,
    postVowelGlideMultiplier: config.hiatusPolicy?.postVowelGlideMultiplier,
    clusterWeights: buildClusterWeightMaps(config.clusterWeights),
  };
}

/** Build a legacy-weighted root engine from its config and the shared phonology. */
export function createLegacyWeightedEngine(config: LegacyWeightedConfig, phonology: RootPhonology): RootEngine {
  const rules: RootRules = rootRules(config, phonology);
  const runtime = buildLegacySelectionRuntime(config, phonology);
  const { onsetLength, codaLength } = config.generationWeights;
  return legacyWeightedEngine(runtime, {
    shape: {
      onsetLength,
      codaLength,
      planGuardProbability: config.hiatusPolicy?.planGuardProbability,
    },
    clusterLimits: rules.tables.clusterLimits,
    maxOnsetLength: rules.tables.maxOnsetLength,
    maxCodaLength: rules.tables.maxCodaLength,
  }, rules);
}
