import { describe, expect, it } from "vitest";
import { englishConfig } from "../config/english.js";
import { createGenerator, generateWord, generateWords } from "./generate.js";
import { findExample } from "../test-support/find-example.js";

describe("lexical composition before surface realization", () => {
  it("detaches an affixed word's lexical form from its surface syllables and phonemes", () => {
    const { word } = findExample(
      candidate => candidate.trace?.morphology?.template !== "bare",
      { property: "an affixed word", limit: 50 },
    );
    const lexical = word.lexical!;
    expect(lexical.syllables).not.toBe(word.syllables);
    const surfaceObjects = new Set<object>(word.syllables.flatMap(syllable =>
      [syllable, ...syllable.onset, ...syllable.nucleus, ...syllable.coda]));
    for (const syllable of [...lexical.syllables, ...lexical.root]) {
      expect(surfaceObjects.has(syllable)).toBe(false);
      for (const phoneme of [...syllable.onset, ...syllable.nucleus, ...syllable.coda]) {
        expect(surfaceObjects.has(phoneme)).toBe(false);
      }
    }
  });

  it("keeps lexical objects independent of each other and the returned surface", () => {
    const generator = createGenerator(englishConfig);
    const { seed } = findExample(
      candidate => candidate.trace?.morphology?.template !== "bare",
      { generator, property: "an affixed word", limit: 50 },
    );
    const word = generator.generateWord({ seed, morphology: true });
    const originalRootSound = word.lexical!.root[0].nucleus[0].sound;
    const originalDerivedSound = word.lexical!.syllables[0].nucleus[0].sound;
    word.syllables[0].nucleus[0].sound = "changed-surface";
    expect(word.lexical!.syllables[0].nucleus[0].sound).toBe(originalDerivedSound);
    word.lexical!.syllables[0].nucleus[0].sound = "changed-derived";
    expect(word.lexical!.root[0].nucleus[0].sound).toBe(originalRootSound);
  });

  it("tracing does not change lexical or surface generation", () => {
    for (let seed = 0; seed < 50; seed++) {
      const plain = generateWord({ seed, morphology: true });
      const traced = generateWord({ seed, morphology: true, trace: true });
      expect({ ...traced, trace: undefined }).toEqual(plain);
    }
  });

  it("has exactly one primary and no primary reduced vowels in a default affixed sample", { timeout: 60_000 }, () => {
    const words = generateWords(3_000, { seed: 908172, morphology: true, trace: true });
    let unstressedSchwas = 0;
    for (const word of words) {
      const primary = word.syllables.filter(syllable => syllable.stress === "ˈ");
      expect(primary).toHaveLength(1);
      for (const vowel of primary[0].nucleus) {
        expect(vowel.sound).not.toBe("ə");
        expect(vowel.reduced).toBeUndefined();
      }
      unstressedSchwas += word.syllables.filter(syllable => !syllable.stress && syllable.nucleus.some(vowel => vowel.sound === "ə")).length;
    }
    expect(unstressedSchwas).toBeGreaterThan(0);
  });
});
