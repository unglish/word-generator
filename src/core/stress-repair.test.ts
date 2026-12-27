import { describe, it, expect } from "vitest";
import { createSeededRng, generateWords } from "../index.js";

describe("stress-aware nucleus re-pick", () => {
  it("leaves no secondary stress on a final rhotic with joint-rime-onset", () => {
    const rand = createSeededRng(476);
    const words = generateWords(4_000, { rand });
    const rhoticFinals = words
      .filter(({ syllables }) => syllables.length > 1)
      .map(({ syllables }) => syllables[syllables.length - 1])
      .filter(({ nucleus }) => nucleus[0]?.sound === "ɚ");
    expect(rhoticFinals.length).toBeGreaterThan(100);
    expect(rhoticFinals.some(({ stress }) => stress === "ˈ")).toBe(true);
    expect(rhoticFinals.some(({ stress }) => stress === "ˌ")).toBe(false);
  });

  it("standalone monosyllables retain lexical stress without an IPA stress mark", () => {
    const words = generateWords(1_000, { seed: 456, syllableCount: 1, morphology: false });
    for (const word of words) {
      expect(word.syllables[0].stress).toBe("ˈ");
      expect(word.pronunciation).not.toContain("ˈ");
    }
  });
});
