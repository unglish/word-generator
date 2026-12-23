import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";

describe("a config that bans TRAP before the velar nasal", () => {
  it("bans /æŋ/ when configured in bannedNucleusCodaCombinations", () => {
    const generator = createGenerator({
      ...englishConfig,
      codaConstraints: {
        ...englishConfig.codaConstraints,
        bannedNucleusCodaCombinations: [
          ...(englishConfig.codaConstraints?.bannedNucleusCodaCombinations ?? []),
          { nucleus: ["æ"], coda: ["ŋ"] },
        ],
      },
    });
    for (let seed = 0; seed < 300; seed++) {
      const syllables = generator.generateWord({ seed, morphology: false }).lexical!.root;
      for (const s of syllables) {
        expect(s.nucleus.some(p => p.sound === "æ") && s.coda.some(p => p.sound === "ŋ")).toBe(false);
      }
    }
  });
});
