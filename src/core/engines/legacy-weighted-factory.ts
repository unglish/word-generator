/**
 * Registry factory for the legacy-weighted root engine.
 */
import type { LanguageConfig } from "../../config/language.js";
import { createLegacyWeightedEngine, type LegacySelectionRuntime } from "../legacy-weighted.js";
import type { RootEngine, RootEngineFactory, VarietyRules } from "../root-engine.js";
import { DEFAULT_ROOT_ENGINE_ID, registerRootEngine } from "./registry.js";

function buildClusterWeightMaps(
  config: LanguageConfig,
): LegacySelectionRuntime["clusterWeights"] {
  if (!config.clusterWeights) return undefined;
  return {
    onset: config.clusterWeights.onset
      ? new Map(Object.entries(config.clusterWeights.onset))
      : undefined,
    boundary: config.clusterWeights.boundary
      ? new Map(
        Object.entries(config.clusterWeights.boundary).map(([coda, onsets]) => [
          coda,
          new Map(Object.entries(onsets)),
        ]),
      )
      : undefined,
    coda: config.clusterWeights.coda
      ? typeof config.clusterWeights.coda === "object" &&
          ("final" in config.clusterWeights.coda ||
            "nonFinal" in config.clusterWeights.coda)
        ? {
          final: config.clusterWeights.coda.final
            ? new Map(Object.entries(config.clusterWeights.coda.final))
            : undefined,
          nonFinal: config.clusterWeights.coda.nonFinal
            ? new Map(Object.entries(config.clusterWeights.coda.nonFinal))
            : undefined,
        }
        : new Map(
          Object.entries(config.clusterWeights.coda as Record<string, number>),
        )
      : undefined,
  };
}

export function createLegacyWeightedFromRules(rules: VarietyRules): RootEngine {
  const config = rules.tables.config;
  const selection: LegacySelectionRuntime = {
    ...rules.tables,
    preservedCodaInitials: config.rootRepetition?.preserveCodaInitials
      ? new Set(config.rootRepetition.preserveCodaInitials)
      : undefined,
    clusterWeights: buildClusterWeightMaps(config),
  };
  return createLegacyWeightedEngine(selection, rules);
}

export const legacyWeightedFactory: RootEngineFactory = createLegacyWeightedFromRules;

registerRootEngine(DEFAULT_ROOT_ENGINE_ID, legacyWeightedFactory);
