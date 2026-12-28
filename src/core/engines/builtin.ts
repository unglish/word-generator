/** Register the shipped root engines under their ids. */
import { JOINT_RIME_ONSET_ENGINE_ID, PHONOTACTICS_ENGINE_ID } from "../../config/builtin-ids.js";
import type { RootSection } from "../config-sections.js";
import { createJointRimeOnsetEngine, type JointRimeOnsetConfig } from "./joint-rime-onset.js";
import { createPhonotacticsEngine } from "./phonotactics.js";
import { registerRootEngine } from "./registry.js";

export function jointRimeOnsetConfig(root: RootSection): JointRimeOnsetConfig {
  if (!root.model) throw new Error("joint-rime-onset requires root.fittedRoots.");
  return {
    ...root, model: root.model, rootFinalCodas: root.edges.final?.counts,
    glideAfterOpenSyllable: root.postVowelGlideMultiplier !== 0,
  };
}

registerRootEngine({
  id: JOINT_RIME_ONSET_ENGINE_ID,
  shared: true,
  configFromRoot: jointRimeOnsetConfig,
  create: createJointRimeOnsetEngine,
});

registerRootEngine({
  id: PHONOTACTICS_ENGINE_ID,
  shared: true,
  configFromRoot: root => root,
  create: createPhonotacticsEngine,
});
