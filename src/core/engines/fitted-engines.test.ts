import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { listRootEngines } from "./registry.js";
import { INDEPENDENT_ENGINE_ID } from "./independent.js";
import "../../test-support/stub-engines.js";

describe("fitted E3 engines", () => {
  it("registers independent without changing the default", () => {
    expect(listRootEngines()).toContain(INDEPENDENT_ENGINE_ID);
    const { generateWord } = createGenerator(englishConfig);
    expect(generateWord({ seed: 555_100, morphology: false, trace: true }).trace?.engine)
      .toBe("legacy-weighted");
  });

  it("runs independent through the public generator API deterministically", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: INDEPENDENT_ENGINE_ID,
    });
    const a = generateWord({ seed: 555_200, morphology: false, trace: true });
    const b = generateWord({ seed: 555_200, morphology: false, trace: true });
    expect(a.trace?.engine).toBe(INDEPENDENT_ENGINE_ID);
    expect(a.written.clean).toBe(b.written.clean);
    expect(a.pronunciation).toBe(b.pronunciation);
    expect(a.syllables.length).toBeGreaterThan(0);
    expect(a.written.clean.length).toBeGreaterThan(0);
  });
});
