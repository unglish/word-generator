/**
 * Root engine registry. Maps a `LanguageConfig.rootEngine` id to an engine
 * definition translated once from the language config.
 */
import type { LanguageConfig } from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import type { RootEngine, RootPhonology } from "../root-engine.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";

export interface RootEngineDefinition<Config = unknown> {
  readonly id: string;
  configFromLanguage(config: LanguageConfig): Config;
  create(config: Config, phonology: RootPhonology): RootEngine;
}

type EngineBuilder = (config: LanguageConfig, phonology: RootPhonology) => RootEngine;

const builders = new Map<string, EngineBuilder>();

export function registerRootEngine<Config>(definition: RootEngineDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Root engine id must be nonempty.");
  builders.set(definition.id, (config, phonology) =>
    definition.create(definition.configFromLanguage(config), phonology));
}

export function createRootEngineFromLanguage(config: LanguageConfig, phonology: RootPhonology): RootEngine {
  const id = optionalSetting(config, "rootEngine") ?? DEFAULT_ROOT_ENGINE_ID;
  const build = builders.get(id);
  if (!build) {
    const known = listRootEngines().join(", ") || "(none)";
    const replay = ["independent", "vowel-neighbor", "joint-rime"].includes(id)
      ? " Replay the archived engine at https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff"
      : "";
    throw new Error(`Unknown root engine "${id}". Registered: ${known}.${replay}`);
  }
  return build(config, phonology);
}

export function listRootEngines(): string[] {
  return [...builders.keys()].sort();
}

export const DEFAULT_ROOT_ENGINE_ID = JOINT_RIME_ONSET_ENGINE_ID;
