/** Register the shipped root engines under their ids. */
import { jointRimeOnsetConfigFromLanguage, legacyWeightedConfigFromLanguage } from "./language-adapters.js";
import { createJointRimeOnsetEngine, JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import { createLegacyWeightedEngine, LEGACY_WEIGHTED_ENGINE_ID } from "./legacy-weighted-factory.js";
import { registerRootEngine } from "./registry.js";

registerRootEngine({
  id: LEGACY_WEIGHTED_ENGINE_ID,
  configFromLanguage: legacyWeightedConfigFromLanguage,
  create: createLegacyWeightedEngine,
});

registerRootEngine({
  id: JOINT_RIME_ONSET_ENGINE_ID,
  configFromLanguage: jointRimeOnsetConfigFromLanguage,
  create: createJointRimeOnsetEngine,
});
