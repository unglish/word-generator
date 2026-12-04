/**
 * Public-API regressions for the S2 engine contract (#575 review).
 */
import { describe, expect, it } from "vitest";
import { findExample } from "../test-support/find-example.js";
import {
  createGenerator,
  englishConfig,
  type LanguageConfig,
} from "../index.js";
import { registerRootEngine } from "./engines/registry.js";
import { legacyWeightedConfigFromLanguage } from "./engines/language-adapters.js";
import { createLegacyWeightedEngine, type LegacyWeightedConfig } from "./engines/legacy-weighted-factory.js";
import type { RootEngine, RootPhonology } from "./root-engine.js";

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
    const { options } = findExample(word => word.syllables[0].coda.map(phone => phone.sound).join(",") === "n,d", {
      property: "a root ending in /nd/ before applying a zero weight",
      limit: 1_000, options: { mode: "lexicon", morphology: false, syllableCount: 1 },
    });
    const word = createGenerator(withFinalCodaWeight("n,d", 0)).generateWord(options);
    expect(word.syllables[0].coda.map(phone => phone.sound)).not.toEqual(["n", "d"]);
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
    const generator = createGenerator(config);
    findExample(word => word.syllables[0].onset.map(phone => phone.sound).join(",") === "s,t,r", {
      property: "the explicitly allowed /str/ onset", generator, limit: 2_000,
      options: { mode: "lexicon", morphology: false, syllableCount: 1 },
    });

    for (let seed = 0; seed < 200; seed++) {
      const sample = generator.generateWord({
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

    const { options } = findExample(word => word.syllables[0].coda.map(phone => phone.sound).join(",") === "n,s", {
      property: "a root ending in /ns/ before applying an equal-length ban",
      limit: 1_000, options: { mode: "lexicon", morphology: false, syllableCount: 1 },
    });
    const word = createGenerator(config).generateWord(options);
    expect(word.syllables[0].coda.map(phone => phone.sound)).not.toEqual(["n", "s"]);
  });

  it("keeps engine_word draws identical across root attempts", () => {
    const draws: number[] = [];
    registerRootEngine({
      id: "probe-word-stream",
      configFromLanguage: legacyWeightedConfigFromLanguage,
      create: (config: LegacyWeightedConfig, phonology: RootPhonology): RootEngine => {
        const legacy = createLegacyWeightedEngine(config, phonology);
        return {
          id: "probe-word-stream",
          planShape: (targets, rand) => legacy.planShape(targets, rand),
          buildRoot(plans, input) {
            draws.push(input.wordStream()());
            return legacy.buildRoot(plans, input);
          },
        };
      },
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
