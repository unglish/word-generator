/**
 * Stub root engines for the S2 seam (#555 / X1 step 5).
 *
 * `mora` only records what a mora engine would need. Import this module to register it.
 */
import type { Syllable, SyllableShapePlan } from "../types.js";
import type { RootEngine } from "../core/root-engine.js";
import { registerRootEngine } from "../core/engines/registry.js";

/** Gaps a mora engine would need before G6 can express Japanese-like roots. */
export const MORA_ENGINE_GAPS = [
  "mora plans (plan type is still SyllableShapePlan)",
  "geminates across syllables",
  "pitch accent (Syllable.stress is only ˈ/ˌ)",
] as const;

/** What a mora engine's config would name. The stub reads none of it. */
export interface MoraStubConfig {
  readonly name: string;
}

/**
 * Mora stub: throws with the G6 gap list. Compile-checks the RootEngine shape.
 */
export function createMoraStub(config: MoraStubConfig): RootEngine {
  const message = `mora engine cannot express: ${MORA_ENGINE_GAPS.join("; ")}`;
  return {
    id: "mora",
    name: config.name,
    planShape(): readonly SyllableShapePlan[] {
      throw new Error(message);
    },
    buildRoot(): Syllable[] {
      throw new Error(message);
    },
  };
}

registerRootEngine({
  id: "mora",
  configFromLanguage: (config): MoraStubConfig => ({ name: config.name }),
  create: createMoraStub,
});
