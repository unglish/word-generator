import { describe, expect, it } from "vitest";
import { findExample } from "../test-support/find-example.js";
import { createGenerator, englishConfig, type LanguageConfig } from "../index.js";
import { registerRootEngine } from "./engines/registry.js";
import { jointRimeOnsetConfig } from "./engines/builtin.js";
import { createJointRimeOnsetEngine, type JointRimeOnsetConfig } from "./engines/joint-rime-onset.js";
import type { RootEngine, RootPhonology } from "./root-engine.js";

describe("engine contract", () => {
  it("honours an explicit word-final coda ban through the public API", () => {
    const config: LanguageConfig = {
      ...englishConfig,
      bannedWordFinalCodas: [...(englishConfig.bannedWordFinalCodas ?? []), ["n", "s"]],
    };
    const { options } = findExample(word => word.syllables[0].coda.map(phone => phone.sound).join(",") === "n,s", {
      property: "a root ending in /ns/ before applying an explicit ban",
      limit: 1_000, options: { morphology: false, syllableCount: 1 },
    });
    const word = createGenerator(config).generateWord(options);
    expect(word.syllables[0].coda.map(phone => phone.sound)).not.toEqual(["n", "s"]);
  });

  it("keeps engine_word draws identical across root attempts", () => {
    const draws: number[] = [];
    registerRootEngine({
      id: "probe-word-stream",
      configFromRoot: jointRimeOnsetConfig,
      create: (config: JointRimeOnsetConfig, phonology: RootPhonology): RootEngine => {
        const inner = createJointRimeOnsetEngine(config, phonology);
        return {
          ...inner,
          id: "probe-word-stream",
          buildRoot(plans, input) {
            draws.push(input.wordStream()());
            return inner.buildRoot(plans, input);
          },
        };
      },
    });

    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "probe-word-stream" });
    const { options } = findExample(
      (candidate) => (candidate.trace?.selection?.attemptsExecuted ?? 0) > 1,
      { property: "a root taking more than one attempt", limit: 200, generator: { generateWord }, options: { morphology: false } },
    );
    draws.length = 0;
    const word = generateWord({ ...options, trace: true });
    const attempts = word.trace?.selection?.attemptsExecuted ?? 0;
    expect(attempts).toBeGreaterThan(1);
    expect(draws.length).toBe(attempts);
    expect(new Set(draws).size).toBe(1);
  });

  it("passes an engine's own error to the caller", () => {
    registerRootEngine({
      id: "probe-error",
      configFromRoot: () => undefined,
      create: (): RootEngine => ({
        id: "probe-error",
        planShape: () => { throw new Error("probe-error cannot plan"); },
        buildRoot: () => [],
      }),
    });
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "probe-error" });
    expect(() => generateWord({ seed: 1, morphology: false })).toThrow("probe-error cannot plan");
  });
});
