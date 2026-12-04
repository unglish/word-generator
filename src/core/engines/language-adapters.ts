/**
 * Translate a `LanguageConfig` into each shipped engine's own config.
 *
 * These adapters keep `createGenerator(languageConfig)` working. They run once,
 * when a generator is created. The engines themselves never see the language
 * config, and the pipeline never reads an engine config.
 */
import { phonemes as englishPhonemes } from "../../elements/phonemes.js";
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type LanguageConfig,
} from "../../config/language.js";
import type { GenerationMode } from "../../types.js";
import { rootPhonotacticsFromLanguage } from "../phonotactic-tables.js";
import type { RootRulesConfig } from "../root-engine.js";
import { loadFittedEngineTables } from "./fitted-data.js";
import type { JointRimeOnsetConfig } from "./joint-rime-onset.js";
import type { LegacyWeightedConfig } from "./legacy-weighted-factory.js";

function rootRulesFromLanguage(config: LanguageConfig): RootRulesConfig {
  return {
    phonotactics: rootPhonotacticsFromLanguage(config),
    stress: config.pronunciation.stress,
    repairs: config.rootRepairs ?? DEFAULT_ROOT_REPAIRS,
    unstressedRootNuclei: config.unstressedRootNuclei,
  };
}

/** The legacy-weighted config a language config describes. */
export function legacyWeightedConfigFromLanguage(config: LanguageConfig): LegacyWeightedConfig {
  const { onsetLength, codaLength, probability, boundaryPolicy } = config.generationWeights;
  return {
    name: config.name,
    ...rootRulesFromLanguage(config),
    generationWeights: { onsetLength, codaLength, probability, boundaryPolicy },
    clusterWeights: config.clusterWeights,
    hiatusPolicy: config.hiatusPolicy,
    preserveCodaInitials: config.rootRepetition?.preserveCodaInitials,
  };
}

/**
 * The joint-rime-onset config a language config describes. The fitted model
 * and its onset classes are the bundled English ones, whatever the language
 * config's inventory.
 */
export function jointRimeOnsetConfigFromLanguage(config: LanguageConfig): JointRimeOnsetConfig {
  const { onsetLength, codaLength, boundaryPolicy } = config.generationWeights;
  const rootFinalCodas: Partial<Record<GenerationMode, Readonly<Record<string, number>>>> = {};
  for (const [mode, profile] of Object.entries(codaLength.rootFinalByMode ?? {})) {
    if (profile) rootFinalCodas[mode as GenerationMode] = profile.counts;
  }
  return {
    name: config.name,
    ...rootRulesFromLanguage(config),
    model: loadFittedEngineTables(),
    onsetClassInventory: englishPhonemes,
    shape: {
      onsetLength,
      codaLength,
      planGuardProbability: config.hiatusPolicy?.planGuardProbability,
    },
    rootFinalCodas,
    boundaryDrops: boundaryPolicy,
    glideAfterOpenSyllable: config.hiatusPolicy?.postVowelGlideMultiplier !== 0,
    hiatusBridges: config.hiatusPolicy?.fallbackBridgeOnsets ?? defaultFallbackBridgeOnsets(),
    preserveCodaInitials: config.rootRepetition?.preserveCodaInitials,
  };
}
