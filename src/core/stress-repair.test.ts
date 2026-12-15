import { describe, it, expect } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWords } from "../index.js";
import { findExample } from "../test-support/find-example.js";

describe("stress-aware nucleus re-pick", () => {
  it("keeps schwa out of stress in both the lexical and surface forms", () => {
    // The default engine plans stress before its vowels and never stresses a schwa;
    // legacy-weighted draws fitted stress after the sounds, so the draw can land on one.
    const { word } = findExample(
      candidate => candidate.trace!.stages.find(stage => stage.name === "applyStress")!.after
        .some(syllable => syllable.stress && syllable.nucleus.includes("ə")),
      {
        property: "a word whose stress draw lands on a schwa", limit: 200, firstSeed: 5_000_000,
        generator: createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" }),
      },
    );
    const schwas = [...word.lexical!.syllables, ...word.syllables]
      .filter(syllable => syllable.nucleus.some(({ sound }) => sound === "ə"));
    expect(schwas.length).toBeGreaterThan(0);
    for (const syllable of schwas) expect(syllable.stress, word.pronunciation).toBeUndefined();
  });

  it.each(["legacy-weighted", "joint-rime-onset"])("leaves no secondary stress on a final rhotic with %s", rootEngine => {
    const generator = createGenerator({ ...englishConfig, rootEngine });
    const rand = createSeededRng(476);
    const words = Array.from({ length: 12_000 }, () => generator.generateWord({ rand }));
    const rhoticFinals = words
      .filter(({ syllables }) => syllables.length > 1)
      .map(({ syllables }) => syllables[syllables.length - 1])
      .filter(({ nucleus }) => nucleus[0]?.sound === "ɚ");
    expect(rhoticFinals.length).toBeGreaterThan(300);
    expect(rhoticFinals.some(({ stress }) => stress === "ˈ")).toBe(true);
    expect(rhoticFinals.some(({ stress }) => stress === "ˌ")).toBe(false);
  });

  it("has no stressed schwa in 10,000 bare words", { timeout: 20_000 }, () => {
    const words = generateWords(10_000, { seed: 123, morphology: false });
    let stressedSchwaCount = 0;

    for (const word of words) {
      for (const syl of word.syllables) {
        if (syl.stress && syl.nucleus[0]?.sound === "ə") {
          stressedSchwaCount++;
        }
      }
    }

    expect(stressedSchwaCount).toBe(0);
  });

  it("standalone monosyllables retain lexical stress without an IPA stress mark", { timeout: 20_000 }, () => {
    const words = generateWords(10_000, { seed: 456, syllableCount: 1, morphology: false });
    let schwaCount = 0;

    for (const word of words) {
      expect(word.syllables[0].stress).toBe("ˈ");
      expect(word.pronunciation).not.toContain("ˈ");
      if (word.syllables[0]?.nucleus[0]?.sound === "ə") {
        schwaCount++;
      }
    }

    expect(schwaCount).toBe(0);
  });
});
