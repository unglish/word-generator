/** Register the shipped root engine under its id. */
import { jointRimeOnsetConfigFromLanguage } from "./language-adapters.js";
import { createJointRimeOnsetEngine, JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import { registerRootEngine } from "./registry.js";

registerRootEngine({
  id: JOINT_RIME_ONSET_ENGINE_ID,
  configFromLanguage: jointRimeOnsetConfigFromLanguage,
  create: createJointRimeOnsetEngine,
});
