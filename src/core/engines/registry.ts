/**
 * Root engine registry (#555 S2 / X1 D6).
 *
 * Engines are plain factory functions. There is no plugin loading.
 */
import type { RootEngineFactory } from "../root-engine.js";

const factories = new Map<string, RootEngineFactory>();
const archivedEngines = new Set(["independent", "vowel-neighbor", "joint-rime"]);

/** Register or replace a root engine factory under `id`. */
export function registerRootEngine(id: string, factory: RootEngineFactory): void {
  if (!id.trim()) throw new Error("Root engine id must be nonempty.");
  factories.set(id, factory);
}

/** Look up a registered factory; throws when missing. */
export function getRootEngineFactory(id: string): RootEngineFactory {
  const factory = factories.get(id);
  if (!factory) {
    const known = [...factories.keys()].sort().join(", ") || "(none)";
    if (archivedEngines.has(id)) {
      throw new Error(`Unknown root engine "${id}". Registered: ${known}. Replay the archived engine at https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff`);
    }
    throw new Error(`Unknown root engine "${id}". Registered: ${known}.`);
  }
  return factory;
}

/** Registered engine ids, sorted. */
export function listRootEngines(): string[] {
  return [...factories.keys()].sort();
}

export const DEFAULT_ROOT_ENGINE_ID = "legacy-weighted";
