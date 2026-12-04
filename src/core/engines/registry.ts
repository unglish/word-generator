/**
 * Root engine registry (#555 S2 / X1 D6).
 *
 * Maps a `LanguageConfig.rootEngine` id to an engine definition. There is no
 * plugin loading. A definition translates the language config into the
 * engine's own config once, when a generator is created; the engine never
 * receives the language config.
 */
import type { LanguageConfig } from "../../config/language.js";
import { LEGACY_WEIGHTED_ENGINE_ID } from "../legacy-weighted.js";
import type { RootEngine, RootPhonology } from "../root-engine.js";

/** How `createGenerator` builds an engine that a language config selects by id. */
export interface RootEngineDefinition<Config = unknown> {
  readonly id: string;
  /** Translate a language config that selects this engine into the engine's own config. */
  configFromLanguage(config: LanguageConfig): Config;
  /** Build the engine from its own config and the generator's shared phonology. */
  create(config: Config, phonology: RootPhonology): RootEngine;
}

const definitions = new Map<string, RootEngineDefinition>();
const archivedEngines = new Set(["independent", "vowel-neighbor", "joint-rime"]);

/** Register or replace a root engine definition under its id. */
export function registerRootEngine<Config>(definition: RootEngineDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Root engine id must be nonempty.");
  definitions.set(definition.id, definition as RootEngineDefinition);
}

/** Look up a registered definition; throws when missing. */
export function getRootEngineDefinition(id: string): RootEngineDefinition {
  const definition = definitions.get(id);
  if (!definition) {
    const known = [...definitions.keys()].sort().join(", ") || "(none)";
    if (archivedEngines.has(id)) {
      throw new Error(`Unknown root engine "${id}". Registered: ${known}. Replay the archived engine at https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff`);
    }
    throw new Error(`Unknown root engine "${id}". Registered: ${known}.`);
  }
  return definition;
}

/** Build the engine a language config selects, on the phonology built from that config. */
export function createRootEngineFromLanguage(config: LanguageConfig, phonology: RootPhonology): RootEngine {
  const definition = getRootEngineDefinition(config.rootEngine ?? DEFAULT_ROOT_ENGINE_ID);
  return definition.create(definition.configFromLanguage(config), phonology);
}

/** Registered engine ids, sorted. */
export function listRootEngines(): string[] {
  return [...definitions.keys()].sort();
}

/** Engine for a language config that omits `rootEngine`. */
export const DEFAULT_ROOT_ENGINE_ID = LEGACY_WEIGHTED_ENGINE_ID;
