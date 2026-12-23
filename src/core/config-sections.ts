/**
 * Split a `LanguageConfig` into sections, once per generator. Root engines are
 * built from these sections and never see the `LanguageConfig`.
 */
import { DEFAULT_ROOT_ENGINE_ID } from "../config/builtin-ids.js";
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type FittedStressRules,
  type GenerationWeights,
  type LanguageConfig,
  type MedialCodaDrop,
  type MedialOnsetAlternation,
  type RootVowelPairs,
} from "../config/language.js";
import { optionalSetting } from "../config/optional-setting.js";
import { attestedRimes, loadFittedEngineTables } from "./engines/fitted-data.js";
import type { RootPhonotactics } from "./phonotactic-tables.js";
import type { RootRulesConfig } from "./root-engine.js";
import type { BoundaryDropPolicy } from "./segment-boundaries.js";
import type { RootShapeWeights } from "./shape-planner.js";

/** Sounds, which sequences of them are legal, and stress. Built into one set of shared tables. */
export interface PhonologySection extends RootPhonotactics {
  stress: FittedStressRules;
}

/** How roots are built. */
export interface RootSection extends RootRulesConfig {
  engine: string;
  shape: RootShapeWeights;
  /** Lengths of the root's first onset and last coda, which the pipeline draws. */
  edges: {
    initial?: GenerationWeights["onsetLength"]["rootInitial"];
    final?: GenerationWeights["codaLength"]["rootFinal"];
  };
  vowelPairs?: RootVowelPairs;
  /** Whether /j/ and /w/ may start a syllable straight after a vowel. */
  glideAfterOpenSyllable: boolean;
  hiatusBridges: readonly (readonly [string, number])[];
  boundaryDrops: BoundaryDropPolicy;
  medialCodaDrops?: readonly MedialCodaDrop[];
  medialOnsetAlternations?: readonly MedialOnsetAlternation[];
}

export interface ConfigSections {
  phonology: PhonologySection;
  root: RootSection;
}

function phonologySection(config: LanguageConfig): PhonologySection {
  return {
    phonemes: config.phonemes,
    phonemeMaps: config.phonemeMaps,
    sonorityHierarchy: config.sonorityHierarchy,
    invalidClusters: config.invalidClusters,
    syllableStructure: config.syllableStructure,
    clusterLimits: config.clusterLimits,
    sonorityConstraints: config.sonorityConstraints,
    codaConstraints: config.codaConstraints,
    clusterConstraint: config.clusterConstraint,
    forbidOpenCheckedFinal: config.forbidOpenCheckedFinal,
    bannedWordFinalCodas: config.bannedWordFinalCodas,
    attestedRimes: attestedRimes(loadFittedEngineTables()),
    stress: config.pronunciation.stress,
  };
}

function rootSection(config: LanguageConfig): RootSection {
  const { generationWeights: { onsetLength, codaLength, boundaryPolicy }, hiatusPolicy } = config;
  return {
    engine: optionalSetting(config, "rootEngine") ?? DEFAULT_ROOT_ENGINE_ID,
    repairs: config.rootRepairs ?? DEFAULT_ROOT_REPAIRS,
    unstressedRootNuclei: optionalSetting(config, "unstressedRootNuclei"),
    rootRepetition: optionalSetting(config, "rootRepetition"),
    shape: { onsetLength, codaLength, planGuardProbability: hiatusPolicy?.planGuardProbability },
    edges: {
      initial: optionalSetting(onsetLength, "rootInitial"),
      final: optionalSetting(codaLength, "rootFinal"),
    },
    vowelPairs: hiatusPolicy?.vowelPairs,
    glideAfterOpenSyllable: hiatusPolicy?.postVowelGlideMultiplier !== 0,
    hiatusBridges: hiatusPolicy?.fallbackBridgeOnsets ?? defaultFallbackBridgeOnsets(),
    boundaryDrops: boundaryPolicy,
    medialCodaDrops: optionalSetting(config, "medialCodaDrops"),
    medialOnsetAlternations: optionalSetting(config, "medialOnsetAlternations"),
  };
}

export function configSections(config: LanguageConfig): ConfigSections {
  return { phonology: phonologySection(config), root: rootSection(config) };
}
