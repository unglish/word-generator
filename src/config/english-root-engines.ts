/**
 * English presets for the shipped root engines.
 *
 * Each preset is a complete config in its engine's vocabulary. Both import the
 * English modules they use explicitly; neither reads the English language
 * config. Sharing a module here is a choice, not a requirement.
 */
import { DEFAULT_ROOT_REPAIRS } from "./language.js";
import { lexiconReference } from "./lexicon-reference.js";
import {
  englishClusterWeights,
  englishGenerationWeights,
  englishHiatusPolicy,
  englishPhonotactics,
  englishRootRepetition,
  englishStress,
  englishUnstressedRootNuclei,
} from "./english-roots.js";
import { phonemes } from "../elements/phonemes.js";
import { loadFittedEngineTables } from "../core/engines/fitted-data.js";
import type { JointRimeOnsetConfig } from "../core/engines/joint-rime-onset.js";
import type { LegacyWeightedConfig } from "../core/engines/legacy-weighted-factory.js";

const { onsetLength, codaLength, boundaryPolicy } = englishGenerationWeights;

/** English for the fitted joint-rime-onset engine, the default English engine. */
export const englishJointRimeOnset: JointRimeOnsetConfig = {
  name: "english-joint-rime-onset",
  phonotactics: englishPhonotactics,
  stress: englishStress,
  repairs: DEFAULT_ROOT_REPAIRS,
  unstressedRootNuclei: englishUnstressedRootNuclei,
  rootRepetition: englishRootRepetition,
  model: loadFittedEngineTables(),
  onsetClassInventory: phonemes,
  shape: {
    onsetLength,
    codaLength,
    planGuardProbability: englishHiatusPolicy.planGuardProbability,
  },
  rootFinalCodas: { lexicon: lexiconReference.finalCodaCounts },
  boundaryDrops: boundaryPolicy,
  glideAfterOpenSyllable: true,
  hiatusBridges: englishHiatusPolicy.fallbackBridgeOnsets,
};

/** English for the legacy-weighted engine. */
export const englishLegacyWeighted: LegacyWeightedConfig = {
  name: "english-legacy-weighted",
  phonotactics: englishPhonotactics,
  stress: englishStress,
  repairs: DEFAULT_ROOT_REPAIRS,
  unstressedRootNuclei: englishUnstressedRootNuclei,
  rootRepetition: englishRootRepetition,
  generationWeights: englishGenerationWeights,
  clusterWeights: englishClusterWeights,
  hiatusPolicy: englishHiatusPolicy,
};
