/** Register the shipped root engine under its id. */
import { JOINT_RIME_ONSET_ENGINE_ID } from "../../config/builtin-ids.js";
import type { RootSection } from "../config-sections.js";
import { loadFittedEngineTables } from "./fitted-data.js";
import { createJointRimeOnsetEngine, type JointRimeOnsetConfig } from "./joint-rime-onset.js";
import { registerRootEngine } from "./registry.js";

export function jointRimeOnsetConfig(root: RootSection): JointRimeOnsetConfig {
  return { ...root, model: loadFittedEngineTables(), rootFinalCodas: root.edges.final?.counts };
}

registerRootEngine({
  id: JOINT_RIME_ONSET_ENGINE_ID,
  shared: true,
  configFromRoot: jointRimeOnsetConfig,
  create: createJointRimeOnsetEngine,
});
