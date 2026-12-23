/**
 * Root engine registry. Maps an engine id to a definition that builds the engine
 * from the config's root section.
 */
import type { RootSection } from "../config-sections.js";
import type { RootEngine, RootPhonology } from "../root-engine.js";

export interface RootEngineDefinition<Config = unknown> {
  readonly id: string;
  configFromRoot(root: RootSection): Config;
  create(config: Config, phonology: RootPhonology): RootEngine;
}

type EngineBuilder = (root: RootSection, phonology: RootPhonology) => RootEngine;

const builders = new Map<string, EngineBuilder>();

export function registerRootEngine<Config>(definition: RootEngineDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Root engine id must be nonempty.");
  builders.set(definition.id, (root, phonology) =>
    definition.create(definition.configFromRoot(root), phonology));
}

export function createRootEngine(root: RootSection, phonology: RootPhonology): RootEngine {
  const id = root.engine;
  const build = builders.get(id);
  if (!build) {
    const known = listRootEngines().join(", ") || "(none)";
    const replay = ["independent", "vowel-neighbor", "joint-rime"].includes(id)
      ? " Replay the archived engine at https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff"
      : "";
    throw new Error(`Unknown root engine "${id}". Registered: ${known}.${replay}`);
  }
  return build(root, phonology);
}

export function listRootEngines(): string[] {
  return [...builders.keys()].sort();
}
