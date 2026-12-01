/**
 * Public-API regressions for the S2 engine contract (#575 review).
 */
import { describe, expect, it } from "vitest";
import {
  createGenerator,
  englishConfig,
  type LanguageConfig,
} from "../index.js";
import {
  DEFAULT_ROOT_ENGINE_ID,
  getRootEngineFactory,
  registerRootEngine,
} from "./engines/registry.js";
import "./engines/legacy-weighted-factory.js";
import type { RootEngine, VarietyRules } from "./root-engine.js";

function withFinalCodaWeight(key: string, weight: number): LanguageConfig {
  const coda = englishConfig.clusterWeights?.coda;
  const final =
    coda && typeof coda === "object" && "final" in coda && coda.final
      ? { ...coda.final }
      : {};
  final[key] = weight;
  return {
    ...englishConfig,
    clusterWeights: {
      ...englishConfig.clusterWeights,
      coda: {
        ...(typeof coda === "object" && coda && ("final" in coda || "nonFinal" in coda)
          ? coda
          : {}),
        final,
      },
    },
  };
}

describe("engine contract (#575)", () => {
  it("honours a custom zero final-coda weight through the public API", () => {
    const { generateWord } = createGenerator(withFinalCodaWeight("n,d", 0));
    const word = generateWord({
      seed: 51,
      mode: "lexicon",
      morphology: false,
      syllableCount: 1,
      trace: true,
    });
    expect(word.written.clean).toBe("nence");
    expect(word.pronunciation).toBe("nɛns");
    expect(word.syllables[0]?.coda.map((p) => p.sound)).not.toEqual(["n", "d"]);
  });

  it("honours a custom below-threshold onset weight through the public API", () => {
    const config: LanguageConfig = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: {
          ...englishConfig.clusterWeights?.onset,
          "t,r": 0,
        },
      },
    };
    const { generateWord } = createGenerator(config);
    for (let seed = 0; seed < 200; seed++) {
      const word = generateWord({
        seed,
        mode: "lexicon",
        morphology: false,
        syllableCount: 1,
      });
      const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
      expect(onset.join(","), `seed ${seed}`).not.toBe("t,r");
    }
  });

  it("keeps longest-match onset rules: forbid /tr/, allow /str/", () => {
    const config: LanguageConfig = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: {
          ...englishConfig.clusterWeights?.onset,
          "t,r": 0,
          "s,t,r": 50,
        },
      },
    };
    const { generateWord } = createGenerator(config);
    const word = generateWord({
      seed: 284,
      mode: "lexicon",
      morphology: false,
      syllableCount: 1,
      trace: true,
    });
    expect(word.written.clean).toBe("string");
    expect(word.pronunciation).toBe("strɛŋ");
    expect(word.syllables[0]?.onset.map((p) => p.sound)).toEqual(["s", "t", "r"]);

    for (let seed = 0; seed < 200; seed++) {
      const sample = generateWord({
        seed,
        mode: "lexicon",
        morphology: false,
        syllableCount: 1,
      });
      const onset = sample.syllables[0]?.onset.map((p) => p.sound) ?? [];
      expect(onset.join(","), `seed ${seed}`).not.toBe("t,r");
    }
  });

  it("lets an explicit equal-length final-coda ban beat a positive weight", () => {
    const config: LanguageConfig = {
      ...englishConfig,
      bannedWordFinalCodas: [
        ...(englishConfig.bannedWordFinalCodas ?? []),
        ["n", "s"],
      ],
    };
    // English keeps a positive final weight for /ns/; the explicit ban must win.
    const coda = config.clusterWeights?.coda;
    expect(
      coda &&
        typeof coda === "object" &&
        "final" in coda &&
        (coda.final?.["n,s"] ?? 0) >= 0.01,
    ).toBe(true);

    const { generateWord } = createGenerator(config);
    const word = generateWord({
      seed: 19,
      mode: "lexicon",
      morphology: false,
      syllableCount: 1,
      trace: true,
    });
    expect(word.written.clean).not.toBe("freence");
    expect(word.pronunciation).not.toBe("fri:ns");
    expect(word.syllables[0]?.coda.map((p) => p.sound)).not.toEqual(["n", "s"]);
    expect(word.written.clean).toBe("freend");
    expect(word.pronunciation).toBe("fri:nd");
  });

  it("keeps engine_word draws identical across root attempts", () => {
    const draws: number[] = [];
    registerRootEngine("probe-word-stream", (rules: VarietyRules): RootEngine => {
      const legacy = getRootEngineFactory(DEFAULT_ROOT_ENGINE_ID)(rules);
      return {
        id: "probe-word-stream",
        buildRoot(plans, input) {
          draws.push(input.wordStream()());
          return legacy.buildRoot(plans, input);
        },
      };
    });

    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: "probe-word-stream",
    });
    draws.length = 0;
    const word = generateWord({ seed: 0, morphology: false, trace: true });
    const attempts = word.trace?.selection?.attemptsExecuted ?? 0;
    expect(attempts).toBeGreaterThan(1);
    expect(draws.length).toBe(attempts);
    expect(new Set(draws).size).toBe(1);
    expect(draws[0]).toBeCloseTo(0.0022913850843906403, 12);
  });
});
