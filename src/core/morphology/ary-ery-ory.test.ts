import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";

const morphology = englishConfig.morphology!;

function suffixOnly(written: string): ReturnType<typeof createGenerator> {
  return createGenerator({
    ...englishConfig,
    morphology: {
      ...morphology,
      suffixes: morphology.suffixes.filter(affix => affix.written === written),
      templateWeights: { bare: 0, prefixed: 0, suffixed: 100, both: 0 },
    },
  });
}

const sounds = (phonemes: readonly { sound: string }[]): string => phonemes.map(({ sound }) => sound).join(" ");

describe("-ary, -ory and -ery (#477)", () => {
  it.each(["ary", "ory", "ery"])("-%s ends in /ɚ.i:/", suffix => {
    const generator = suffixOnly(suffix);
    for (let seed = 0; seed < 200; seed++) {
      const word = generator.generateWord({ seed, trace: true });
      expect(word.trace?.morphology?.suffix).toBe(suffix);
      expect(word.written.clean.endsWith(suffix)).toBe(true);
      const [first, last] = word.syllables.slice(-2);
      expect([sounds(first.nucleus), sounds(first.coda), sounds(last.nucleus)]).toEqual(["ɚ", "", "i:"]);
    }
  });
});
