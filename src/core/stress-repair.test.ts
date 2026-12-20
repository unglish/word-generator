import { describe, it, expect } from "vitest";
import { createSeededRng, generateWords } from "../index.js";

describe("stress-aware nucleus re-pick", () => {
  it("leaves no secondary stress on a final rhotic with joint-rime-onset", () => {
    const rand = createSeededRng(476);
    const words = generateWords(12_000, { rand });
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
