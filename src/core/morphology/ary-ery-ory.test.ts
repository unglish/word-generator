/**
 * Regression tests for #477: `-ary` and `-ery` came out as /ɪr.i:/ because
 * their unstressed /ɛ/ reduced. American English has a secondary-stressed
 * /ˌɛr.i/ and /ˌɔr.i/ for `-ary` and `-ory`, and /ɚ.i/ for `-ery`.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { Affix, LanguageConfig } from "../../config/language.js";
import type { Word } from "../../types.js";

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

function words(written: string, count: number): Word[] {
  const generator = suffixOnly(written);
  return Array.from({ length: count }, (_, seed) => generator.generateWord({ seed, trace: true }));
}

const sounds = (phonemes: readonly { sound: string }[]): string => phonemes.map(({ sound }) => sound).join(" ");

describe("-ary, -ory and -ery vowels (#477)", () => {
  it.each([
    { suffix: "ary", vowel: "ɛ" },
    { suffix: "ory", vowel: "ɔ" },
  ])("-$suffix keeps a full secondary-stressed /$vowel/ before /r.i:/", ({ suffix, vowel }) => {
    for (const word of words(suffix, 200)) {
      expect(word.trace?.morphology?.suffix).toBe(suffix);
      expect(word.written.clean.endsWith(suffix)).toBe(true);
      const [first, last] = word.syllables.slice(-2);
      expect({ stress: first.stress, nucleus: sounds(first.nucleus), coda: sounds(first.coda) })
        .toEqual({ stress: "ˌ", nucleus: vowel, coda: "r" });
      expect({ stress: last.stress, nucleus: sounds(last.nucleus) }).toEqual({ stress: undefined, nucleus: "i:" });
      expect(word.syllables.filter(syllable => syllable.stress === "ˈ")).toHaveLength(1);
    }
  });

  it("-ery ends in /ɚ.i:/", () => {
    for (const word of words("ery", 200)) {
      expect(word.trace?.morphology?.suffix).toBe("ery");
      expect(word.written.clean.endsWith("ery")).toBe(true);
      const [first, last] = word.syllables.slice(-2);
      expect([sounds(first.nucleus), sounds(first.coda), first.stress]).toEqual(["ɚ", "", undefined]);
      expect(sounds(last.nucleus)).toBe("i:");
    }
  });

  it("rejects an affix syllable stress other than secondary", () => {
    const ary = morphology.suffixes.find(affix => affix.written === "ary")!;
    const bad = {
      ...ary,
      syllables: ary.syllables!.map((syllable, index) => index === 0 ? { ...syllable, stress: "primary" } : syllable),
    } as unknown as Affix;
    const config: LanguageConfig = {
      ...englishConfig,
      morphology: { ...morphology, suffixes: [...morphology.suffixes.filter(affix => affix !== ary), bad] },
    };
    expect(() => createGenerator(config)).toThrow(/stress/);
  });
});
