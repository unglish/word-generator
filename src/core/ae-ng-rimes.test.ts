import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, type LanguageConfig } from "../index.js";

function countAengRoots(config: LanguageConfig): number {
  const generator = createGenerator(config);
  return Array.from({ length: 2_000 }, (_, seed) => generator.generateWord({ seed, morphology: false }).lexical!.root)
    .filter(root => root.some(({ nucleus, coda }) =>
      nucleus.some(p => p.sound === "æ") && coda.some(p => p.sound === "ŋ"))).length;
}

describe("a config that bans TRAP before the velar nasal", () => {
  it("bans /æŋ/ when configured in bannedNucleusCodaCombinations", () => {
    expect(countAengRoots(englishConfig)).toBeGreaterThan(0);
    expect(countAengRoots({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        codaConstraints: {
          ...englishConfig.phonology.codaConstraints,
          bannedNucleusCodaCombinations: [
            ...(englishConfig.phonology.codaConstraints?.bannedNucleusCodaCombinations ?? []),
            { nucleus: ["æ"], coda: ["ŋ"] },
          ],
        },
      },
    })).toBe(0);
  });
});
