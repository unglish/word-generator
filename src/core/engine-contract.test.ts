import { describe, expect, it } from "vitest";
import { findExample } from "../test-support/find-example.js";
import { createGenerator, englishConfig, type LanguageConfig } from "../index.js";
import { registerRootEngine } from "./engines/registry.js";
import { jointRimeOnsetConfig } from "./engines/builtin.js";
import { createJointRimeOnsetEngine, type JointRimeOnsetConfig } from "./engines/joint-rime-onset.js";
import type { RootEngine, RootPhonology } from "./root-engine.js";
import type { RootEdgeLengths } from "./shape-planner.js";

describe("engine contract", () => {
  it("honours an explicit word-final coda ban through the public API", () => {
    const config: LanguageConfig = {
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        bannedWordFinalCodas: [...(englishConfig.phonology.bannedWordFinalCodas ?? []), ["n", "s"]],
      },
    };
    const { options } = findExample(word => word.syllables[0].coda.map(phone => phone.sound).join(",") === "n,s", {
      property: "a root ending in /ns/ before applying an explicit ban",
      limit: 1_000, options: { morphology: false, syllableCount: 1 },
    });
    const word = createGenerator(config).generateWord(options);
    expect(word.syllables[0].coda.map(phone => phone.sound)).not.toEqual(["n", "s"]);
  });

  it("samples edges once and reuses them and the engine_word stream across root attempts", () => {
    const draws: number[] = [];
    const sampled: RootEdgeLengths[] = [];
    const planned: RootEdgeLengths[] = [];
    registerRootEngine({
      id: "probe-word-stream",
      configFromRoot: jointRimeOnsetConfig,
      create: (config: JointRimeOnsetConfig, phonology: RootPhonology): RootEngine => {
        const inner = createJointRimeOnsetEngine(config, phonology);
        return {
          ...inner,
          id: "probe-word-stream",
          sampleEdges(lengths, rand) {
            const edges = inner.sampleEdges(lengths, rand);
            sampled.push(edges);
            return edges;
          },
          planShape(targets, rand) {
            planned.push(targets.edges);
            return inner.planShape(targets, rand);
          },
          buildRoot(plans, input) {
            draws.push(input.wordStream()());
            return inner.buildRoot(plans, input);
          },
        };
      },
    });

    const { generateWord } = createGenerator({ ...englishConfig, root: { ...englishConfig.root, engine: "probe-word-stream" } });
    const { options } = findExample(
      (candidate) => (candidate.trace?.selection?.attemptsExecuted ?? 0) > 1,
      { property: "a root taking more than one attempt", limit: 200, generator: { generateWord }, options: { morphology: false } },
    );
    draws.length = 0;
    sampled.length = 0;
    planned.length = 0;
    const word = generateWord({ ...options, trace: true });
    const attempts = word.trace?.selection?.attemptsExecuted ?? 0;
    expect(attempts).toBeGreaterThan(1);
    expect(sampled).toHaveLength(1);
    expect(planned).toHaveLength(attempts);
    for (const edges of planned) expect(edges).toEqual(sampled[0]);
    expect(draws.length).toBe(attempts);
    expect(new Set(draws).size).toBe(1);
  });

  it("passes an engine's own error to the caller", () => {
    registerRootEngine({
      id: "probe-error",
      configFromRoot: () => undefined,
      create: (): RootEngine => ({
        id: "probe-error",
        sampleEdges: () => ({ initialOnsetLength: undefined, finalCodaLength: undefined }),
        planShape: () => { throw new Error("probe-error cannot plan"); },
        buildRoot: () => [],
      }),
    });
    const { generateWord } = createGenerator({ ...englishConfig, root: { ...englishConfig.root, engine: "probe-error" } });
    expect(() => generateWord({ seed: 1, morphology: false })).toThrow("probe-error cannot plan");
  });
});
