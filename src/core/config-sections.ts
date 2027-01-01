/**
 * Split a `LanguageConfig` into sections, once per generator. The sections are
 * copies, and nothing after this step reads the `LanguageConfig`.
 */
import type { JunctionSonority } from "./junction.js";
import { copySettings } from "../config/copy-settings.js";
import { DEFAULT_ROOT_ENGINE_ID, DIRECT_WRITER_ID, NO_WRITER_ID, PHONOTACTICS_ENGINE_ID } from "../config/builtin-ids.js";
import {
  DEFAULT_ROOT_REPAIRS,
  directMapping,
  readFallbackSpelling,
  writerId,
  resolveAspirationRules,
  resolveConsonantRules,
  resolveRootReadings,
  resolveVowelHarmony,
  validateConfig,
  type GenerationWeights,
  type LanguageConfig,
  type MedialCodaDrop,
  type MedialOnsetAlternation,
  type MorphologyConfig,
  type ResolvedAspirationRules,
  type PronunciationConfig,
  type TargetsConfig,
  type RootVowelPairs,
  type StressedRootOpening,
  type StressNucleusRules,
  type StressRules,
  type VowelReductionConfig,
  type WrittenFormConstraints,
} from "../config/language.js";
import { optionalSetting } from "../config/optional-setting.js";
import { attestedRimes, type FittedEngineTables } from "./engines/fitted-data.js";
import type { RootPhonotactics } from "./phonotactic-tables.js";
import type { RootRulesConfig } from "./root-engine.js";
import type { BoundaryDropPolicy } from "./segment-boundaries.js";
import type { RootShapeWeights } from "./shape-planner.js";
import type { FittedSpellings } from "./writers/fitted-tables.js";

/** Sounds, which sequences of them are legal, and stress. Built into one set of shared tables. */
export interface PhonologySection extends RootPhonotactics {
  stress: StressRules & { nucleus: StressNucleusRules };
  requireNucleusWeights?: boolean;
}

/** How roots are built. */
export interface RootSection extends RootRulesConfig {
  engine: string;
  model?: FittedEngineTables;
  shape: RootShapeWeights;
  edges: {
    initial?: GenerationWeights["onsetLength"]["rootInitial"];
    final?: GenerationWeights["codaLength"]["rootFinal"];
  };
  vowelPairs?: RootVowelPairs;
  postVowelGlideMultiplier: number;
  hiatusBridges: readonly (readonly [string, number])[];
  boundaryDrops: BoundaryDropPolicy;
  medialCodaDrops?: readonly MedialCodaDrop[];
  medialOnsetAlternations?: readonly MedialOnsetAlternation[];
}

/** How long roots are. */
export type TargetsSection = TargetsConfig;

export interface PronunciationSection {
  aspiration: ResolvedAspirationRules;
  vowelReduction?: VowelReductionConfig;
  prevocalicOnly: readonly string[];
  /** The part of `rootRepetition` that vowel reduction reads. */
  rootRepetition?: PronunciationConfig["rootRepetition"];
  stressedRootOpening?: StressedRootOpening;
}

export interface SpellingSection {
  writer: string;
  tables?: FittedSpellings;
  mapping?: ReadonlyMap<string, string>;
  /** Every sound the writer has to spell. */
  sounds: readonly string[];
  fallbackSpellings: ReadonlyMap<string, string>;
  constraints: WrittenFormConstraints;
}

export interface ConfigSections {
  phonology: PhonologySection;
  root: RootSection;
  targets: TargetsSection;
  pronunciation: PronunciationSection;
  spelling: SpellingSection;
  morphology?: MorphologyConfig;
}

/** Read each setting before copying. A getter need not enumerate its key. */
function stressSection(stress: StressRules): PhonologySection["stress"] {
  const rule = optionalSetting(stress, "rule");
  const bans = optionalSetting(stress, "nucleus");
  const nucleus = {
    stressedNucleusBan: bans && optionalSetting(bans, "stressedNucleusBan"),
    secondaryStressBan: bans && optionalSetting(bans, "secondaryStressBan"),
  };
  return rule === undefined ? { fitted: stress.fitted!, nucleus } : { rule, nucleus };
}

function phonologySection(config: LanguageConfig["phonology"]): Omit<PhonologySection, "attestedRimes"> {
  return {
    phonemes: config.phonemes,
    phonemeMaps: config.phonemeMaps,
    sonorityHierarchy: config.sonorityHierarchy,
    invalidClusters: config.invalidClusters,
    syllableStructure: config.syllableStructure,
    clusterLimits: config.clusterLimits,
    consonantRules: resolveConsonantRules(config),
    vowelHarmony: resolveVowelHarmony(config),
    sonorityConstraints: config.sonorityConstraints,
    codaConstraints: config.codaConstraints,
    clusterConstraint: config.clusterConstraint,
    checkedVowels: optionalSetting(config, "checkedVowels"),
    medialOnsetDrops: optionalSetting(config, "medialOnsetDrops"),
    bannedWordFinalCodas: config.bannedWordFinalCodas,
    stress: stressSection(config.stress),
  };
}

function rootSection(config: LanguageConfig["root"]): RootSection {
  const { generationWeights: { onsetLength, codaLength, boundaryPolicy }, hiatusPolicy } = config;
  const engine = optionalSetting(config, "engine") ?? DEFAULT_ROOT_ENGINE_ID;
  const phonotactics = engine === PHONOTACTICS_ENGINE_ID;
  return {
    engine,
    model: phonotactics ? undefined : config.fittedRoots,
    repairs: config.rootRepairs ?? DEFAULT_ROOT_REPAIRS,
    unstressedRootNuclei: optionalSetting(config, "unstressedRootNuclei"),
    rootRepetition: optionalSetting(config, "rootRepetition"),
    shape: {
      onsetLength, codaLength, planGuardProbability: hiatusPolicy?.planGuardProbability,
      // The fitted engine has always used the post-vowel row at the start when no edge profile applies.
      initialOnset: phonotactics ? "default" : "followingNucleus",
    },
    edges: {
      initial: optionalSetting(onsetLength, "rootInitial"),
      final: optionalSetting(codaLength, "rootFinal"),
    },
    vowelPairs: hiatusPolicy?.vowelPairs,
    postVowelGlideMultiplier: hiatusPolicy?.postVowelGlideMultiplier ?? 1,
    hiatusBridges: hiatusPolicy?.fallbackBridgeOnsets ?? [],
    boundaryDrops: boundaryPolicy,
    medialCodaDrops: optionalSetting(config, "medialCodaDrops"),
    medialOnsetAlternations: optionalSetting(config, "medialOnsetAlternations"),
  };
}

function pronunciationSection(config: LanguageConfig): PronunciationSection {
  return {
    aspiration: resolveAspirationRules(optionalSetting(config.pronunciation, "aspiration")),
    vowelReduction: optionalSetting(config.pronunciation, "vowelReduction"),
    prevocalicOnly: optionalSetting(config.pronunciation, "prevocalicOnly") ?? [],
    rootRepetition: optionalSetting(config.pronunciation, "rootRepetition"),
    ...resolveRootReadings(config),
  };
}

function spellingSection(config: LanguageConfig): SpellingSection {
  const spelling = optionalSetting(config, "spelling");
  const writer = writerId(spelling);
  if (!spelling || writer === NO_WRITER_ID) {
    return { writer, sounds: [], fallbackSpellings: new Map(), constraints: {} };
  }
  const sounds = config.phonology.phonemes.map(({ sound }) => sound);
  if (writer === DIRECT_WRITER_ID) {
    return { writer, sounds, mapping: directMapping(spelling, sounds), fallbackSpellings: new Map(), constraints: {} };
  }
  const forms = optionalSetting(spelling, "fallbackSpellings");
  return {
    writer,
    tables: spelling.fittedSpellings,
    sounds,
    fallbackSpellings: new Map(sounds.flatMap((sound) => {
      const form = readFallbackSpelling(forms, sound);
      return form === undefined ? [] : [[sound, form] as const];
    })),
    constraints: optionalSetting(spelling, "writtenFormConstraints") ?? {},
  };
}

export function validatedSections(config: LanguageConfig): ConfigSections {
  validateConfig(config);
  return configSections(config);
}

export function configSections(config: LanguageConfig): ConfigSections {
  const { phonology, ...sections } = copySettings({
    phonology: phonologySection(config.phonology),
    root: rootSection(config.root),
    targets: {
      phonemeLengthWeights: config.targets.phonemeLengthWeights,
      phonemeToSyllableWeights: config.targets.phonemeToSyllableWeights,
    },
    pronunciation: pronunciationSection(config),
    spelling: spellingSection(config),
    morphology: config.morphology,
  });
  const { model } = sections.root;
  return {
    ...sections,
    phonology: {
      ...phonology,
      attestedRimes: model && attestedRimes(model),
      requireNucleusWeights: sections.root.engine === PHONOTACTICS_ENGINE_ID,
    },
  };
}

export function junctionSonority({ phonology, root }: LanguageConfig): JunctionSonority {
  return {
    sonorityHierarchy: phonology.sonorityHierarchy,
    consonantRules: resolveConsonantRules(phonology),
    sonorityConstraints: phonology.sonorityConstraints,
    medialOnsetAlternations: root.medialOnsetAlternations,
  };
}
