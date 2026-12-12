import { expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";

it("keeps the rhotic vowel in -ery through surface reduction (#477)", () => {
  const morphology = englishConfig.morphology!;
  const generator = createGenerator({
    ...englishConfig,
    morphology: {
      ...morphology,
      suffixes: morphology.suffixes.filter(affix => affix.written === "ery"),
      templateWeights: { bare: 0, prefixed: 0, suffixed: 100, both: 0 },
    },
  });

  for (let seed = 0; seed < 200; seed++) {
    const word = generator.generateWord({ seed, trace: true });
    expect(word.trace?.morphology?.suffix).toBe("ery");
    expect(word.written.clean.endsWith("ery")).toBe(true);
    const suffix = word.syllables.slice(-2).map(syllable =>
      [...syllable.onset, ...syllable.nucleus, ...syllable.coda].map(phone => phone.sound));
    expect(suffix).toEqual([["ɚ"], ["i:"]]);
  }
});
