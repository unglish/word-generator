/**
 * Root engine registry. Maps an engine id to a definition that builds the engine
 * from the config's root section.
 */
import type { ConfigSections, RootSection } from "../config-sections.js";
import { buildRootPhonology, type RootEngine, type RootPhonology } from "../root-engine.js";
import { shareBySettings } from "../share-by-settings.js";

export interface RootEngineDefinition<Config = unknown> {
  readonly id: string;
  /** Let generators with equal settings use one engine. It must keep nothing that changes a later word. */
  readonly shared?: boolean;
  configFromRoot(root: RootSection): Config;
  create(config: Config, phonology: RootPhonology): RootEngine;
}

/** A root engine and the tables it reads, which the rest of the generator reads too. */
export interface RootParts {
  readonly engine: RootEngine;
  readonly phonology: RootPhonology;
}

type RootSections = Pick<ConfigSections, "root" | "phonology">;

const builders = new Map<string, (sections: RootSections) => RootParts>();

export function registerRootEngine<Config>(definition: RootEngineDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Root engine id must be nonempty.");
  const build = (sections: RootSections): RootParts => {
    const phonology = buildRootPhonology(sections.phonology);
    return { engine: definition.create(definition.configFromRoot(sections.root), phonology), phonology };
  };
  builders.set(definition.id, definition.shared ? shareBySettings(build) : build);
}

export function createRootParts(sections: RootSections): RootParts {
  const id = sections.root.engine;
  const build = builders.get(id);
  if (!build) {
    const known = listRootEngines().join(", ") || "(none)";
    const replay = ["independent", "vowel-neighbor", "joint-rime"].includes(id)
      ? " Replay the archived engine at https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff"
      : "";
    throw new Error(`Unknown root engine "${id}". Registered: ${known}.${replay}`);
  }
  return build(sections);
}

export function listRootEngines(): string[] {
  return [...builders.keys()].sort();
}
