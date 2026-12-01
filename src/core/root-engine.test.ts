import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import {
  DEFAULT_ROOT_ENGINE_ID,
  listRootEngines,
} from "./engines/registry.js";
import "../test-support/stub-engines.js";
import { MORA_ENGINE_GAPS } from "../test-support/stub-engines.js";

describe("root engine swap (S2)", () => {
  it("defaults to legacy-weighted and records the engine id on the trace", () => {
    expect(listRootEngines()).toContain(DEFAULT_ROOT_ENGINE_ID);
    const { generateWord } = createGenerator(englishConfig);
    const word = generateWord({ seed: 555_001, morphology: false, trace: true });
    expect(word.trace?.engine).toBe("legacy-weighted");
  });

  it("runs the fitted independent engine through the public generator API", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: "independent",
    });
    const word = generateWord({ seed: 555_002, morphology: false, trace: true });
    expect(word.written.clean.length).toBeGreaterThan(0);
    expect(word.syllables.length).toBeGreaterThan(0);
    expect(word.trace?.engine).toBe("independent");
  });

  it("lists the mora stub's G6 gaps when invoked", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: "mora",
    });
    expect(() => generateWord({ seed: 555_003, morphology: false })).toThrow(
      MORA_ENGINE_GAPS[0],
    );
  });
});
