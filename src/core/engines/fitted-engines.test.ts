import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { listRootEngines } from "./registry.js";
import { INDEPENDENT_ENGINE_ID } from "./independent.js";
import { JOINT_RIME_ENGINE_ID } from "./joint-rime.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import "../../test-support/stub-engines.js";

describe("fitted E3 engines", () => {
  it("registers all fitted engines without changing the default", () => {
    const registered = listRootEngines();
    expect(registered).toContain(INDEPENDENT_ENGINE_ID);
    expect(registered).toContain(JOINT_RIME_ENGINE_ID);
    expect(registered).toContain(JOINT_RIME_ONSET_ENGINE_ID);
    const { generateWord } = createGenerator(englishConfig);
    expect(generateWord({ seed: 555_100, morphology: false, trace: true }).trace?.engine)
      .toBe("legacy-weighted");
  });

  for (const engine of [INDEPENDENT_ENGINE_ID, JOINT_RIME_ENGINE_ID, JOINT_RIME_ONSET_ENGINE_ID] as const) {
    it(`runs ${engine} through the public generator API deterministically`, () => {
      const { generateWord } = createGenerator({ ...englishConfig, rootEngine: engine });
      const a = generateWord({ seed: 555_200, morphology: false, trace: true });
      const b = generateWord({ seed: 555_200, morphology: false, trace: true });
      expect(a.trace?.engine).toBe(engine);
      expect(a.written.clean).toBe(b.written.clean);
      expect(a.pronunciation).toBe(b.pronunciation);
      expect(a.syllables.length).toBeGreaterThan(0);
      expect(a.written.clean.length).toBeGreaterThan(0);
    });
  }
});
