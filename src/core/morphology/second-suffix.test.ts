import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import { findExample } from "../../test-support/find-example.js";

const morphology = englishConfig.morphology!;

/** English in which every word is a root, `first`, then `second`. */
function always(first: string, second: string) {
  const config: LanguageConfig = {
    ...englishConfig,
    morphology: {
      ...morphology,
      fittedSuffixes: undefined,
      templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
      suffixes: morphology.suffixes.map((affix) => ({ ...affix, frequency: affix.written === first ? 1 : 0 })),
      secondSuffixes: { [first]: { [second]: 1 } },
    },
  };
  return createGenerator(config);
}

const words = (first: string, second: string) => {
  const generator = always(first, second);
  return Array.from({ length: 200 }, (_, seed) => generator.generateWord({ seed, trace: true }));
};

describe("a second suffix", () => {
  it.each([
    ["er", "s", /ers$/, /[zɚ]z$/],
    ["ize", "ed", /ized$/, /aɪzd$/],
    ["ity", "s", /ities$/, /i:z$/],
    ["ize", "s", /izes$/, /aɪz\.[ɪə]z$/],
    ["ly", "est", /liest$/, /li:\.[ɪə]st$/],
    ["ful", "ly", /fully$/, /fə\.li:$/],
  ])("joins -%s and -%s as English does", (first, second, spelling, sound) => {
    for (const word of words(first, second)) {
      expect(word.written.clean).toMatch(spelling);
      expect(word.pronunciation).toMatch(sound);
      expect(word.trace!.morphology!.secondSuffix).toBe(second);
      expect(word.trace!.morphology!.realization!.emittedParts.map((part) => part.text).join("")).toBe(word.written.clean);
    }
  });

  it("stresses -al before -ity, as in nationality", () => {
    for (const word of words("al", "ity")) expect(word.pronunciation).toMatch(/ˈæl\.[ɪə]\.tʰ?i:$/);
  });

  it("turns up in default English", () => {
    findExample((word) => word.trace!.morphology?.secondSuffix !== undefined, { property: "a word with two suffixes", limit: 200 });
  });

  it("rejects chances that add up to more than 1", () => {
    expect(() => createGenerator({ ...englishConfig, morphology: { ...morphology, secondSuffixes: { er: { s: 0.7, ed: 0.4 } } } }))
      .toThrow(/secondSuffixes\.er adds up to more than 1/);
  });
});
