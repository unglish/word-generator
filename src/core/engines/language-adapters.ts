/**
 * Translate a `LanguageConfig` into the shared root phonology and each
 * shipped engine's own config.
 *
 * These adapters keep `createGenerator(languageConfig)` working. They run once,
 * when a generator is created. The engines themselves never see the language
 * config, and the pipeline never reads an engine config.
 */
import type { SoundFirstConfig } from "./sound-first-engine.js";
import { optionalSetting } from "../../config/optional-setting.js";
import type { SoundFirstTables } from "./sound-first-data.js";
import type { FittedEdgeConfig } from "./fitted-common.js";
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type LanguageConfig,
} from "../../config/language.js";
import { buildClusterHardBans, type RootPhonotactics } from "../phonotactic-tables.js";
import { buildRootPhonology, type RootPhonology, type RootRulesConfig } from "../root-engine.js";
import { loadFittedEngineTables } from "./fitted-data.js";
import type { JointRimeOnsetConfig } from "./joint-rime-onset.js";
import type { LegacyWeightedConfig } from "./legacy-weighted-factory.js";

/** The phonotactics a language config describes. */
function rootPhonotacticsFromLanguage(config: LanguageConfig): RootPhonotactics {
  return {
    phonemes: config.phonemes,
    phonemeMaps: config.phonemeMaps,
    sonorityHierarchy: config.sonorityHierarchy,
    invalidClusters: config.invalidClusters,
    maxOnsetLength: config.syllableStructure.maxOnsetLength,
    maxCodaLength: config.syllableStructure.maxCodaLength,
    clusterLimits: config.clusterLimits,
    sonorityConstraints: config.sonorityConstraints,
    codaConstraints: config.codaConstraints,
    clusterConstraint: config.clusterConstraint,
    forbidOpenCheckedFinal: config.forbidOpenCheckedFinal,
    clusterBans: buildClusterHardBans(config),
  };
}

/** Legality tables and stress rules a language config describes, built once. */
export function rootPhonologyFromLanguage(config: LanguageConfig): RootPhonology {
  return buildRootPhonology(rootPhonotacticsFromLanguage(config), config.pronunciation.stress);
}

function rootRulesFromLanguage(config: LanguageConfig): RootRulesConfig {
  return {
    repairs: config.rootRepairs ?? DEFAULT_ROOT_REPAIRS,
    unstressedRootNuclei: optionalSetting(config, "unstressedRootNuclei"),
    rootRepetition: optionalSetting(config, "rootRepetition"),
  };
}

/** The legacy-weighted config a language config describes. */
export function legacyWeightedConfigFromLanguage(config: LanguageConfig): LegacyWeightedConfig {
  const { onsetLength, codaLength, probability, boundaryPolicy } = config.generationWeights;
  return {
    ...rootRulesFromLanguage(config),
    generationWeights: { onsetLength, codaLength, probability, boundaryPolicy },
    clusterWeights: config.clusterWeights,
    hiatusPolicy: config.hiatusPolicy,
  };
}

/** Root rules and fitted English edge distributions used by both English sampling strategies. */
function fittedEdgeConfigFromLanguage(config: LanguageConfig): FittedEdgeConfig {
  const { onsetLength, codaLength } = config.generationWeights;
  return {
    ...rootRulesFromLanguage(config),
    model: loadFittedEngineTables(),
    shape: {
      onsetLength,
      codaLength,
      planGuardProbability: config.hiatusPolicy?.planGuardProbability,
    },
    rootFinalCodas: optionalSetting(codaLength, "rootFinal")?.counts,
    glideAfterOpenSyllable: config.hiatusPolicy?.postVowelGlideMultiplier !== 0,
    hiatusBridges: config.hiatusPolicy?.fallbackBridgeOnsets ?? defaultFallbackBridgeOnsets(),
  };
}

export function jointRimeOnsetConfigFromLanguage(config: LanguageConfig): JointRimeOnsetConfig {
  return {
    ...fittedEdgeConfigFromLanguage(config),
    boundaryDrops: config.generationWeights.boundaryPolicy,
    medialCodaDrops: optionalSetting(config, "medialCodaDrops"),
    medialOnsetAlternations: optionalSetting(config, "medialOnsetAlternations"),
  };
}

export function soundFirstConfigFromLanguage(config: LanguageConfig, windows: SoundFirstTables): SoundFirstConfig {
  return { ...fittedEdgeConfigFromLanguage(config), windows };
}
