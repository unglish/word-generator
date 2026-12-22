/**
 * Translate a `LanguageConfig` into the shared root phonology and the
 * shipped engine's own config once per generator.
 */
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type LanguageConfig,
} from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import { buildClusterHardBans, type RootPhonotactics } from "../phonotactic-tables.js";
import { buildRootPhonology, type RootPhonology } from "../root-engine.js";
import { attestedRimes, loadFittedEngineTables } from "./fitted-data.js";
import type { JointRimeOnsetConfig } from "./joint-rime-onset.js";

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
    attestedRimes: attestedRimes(loadFittedEngineTables()),
  };
}

export function rootPhonologyFromLanguage(config: LanguageConfig): RootPhonology {
  return buildRootPhonology(rootPhonotacticsFromLanguage(config), config.pronunciation.stress);
}

export function jointRimeOnsetConfigFromLanguage(config: LanguageConfig): JointRimeOnsetConfig {
  const { onsetLength, codaLength, boundaryPolicy } = config.generationWeights;
  return {
    repairs: config.rootRepairs ?? DEFAULT_ROOT_REPAIRS,
    unstressedRootNuclei: optionalSetting(config, "unstressedRootNuclei"),
    rootRepetition: optionalSetting(config, "rootRepetition"),
    model: loadFittedEngineTables(),
    shape: {
      onsetLength,
      codaLength,
      planGuardProbability: config.hiatusPolicy?.planGuardProbability,
    },
    rootFinalCodas: optionalSetting(codaLength, "rootFinal")?.counts,
    glideAfterOpenSyllable: config.hiatusPolicy?.postVowelGlideMultiplier !== 0,
    hiatusBridges: config.hiatusPolicy?.fallbackBridgeOnsets ?? defaultFallbackBridgeOnsets(),
    boundaryDrops: boundaryPolicy,
    medialCodaDrops: optionalSetting(config, "medialCodaDrops"),
    medialOnsetAlternations: optionalSetting(config, "medialOnsetAlternations"),
  };
}
