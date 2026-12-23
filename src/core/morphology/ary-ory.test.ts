import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";
import type { Syllable, Word } from "../../types.js";

// English -ary and -ory take their shape from the root syllable they follow
// (#477, #631): a full vowel with secondary stress after an unstressed one
// (military /ˈmɪ.lɪˌtɛr.i:/, category), reduced /ɚ.i:/ after a stressed one
// (binary /ˈbaɪ.nɚ.i:/, factory). A main stress further back than that moves
// into the root's last two syllables (document, documentary).

const morphology = englishConfig.morphology!;

function suffixGenerator(written: string, templateWeights = { bare: 0, prefixed: 0, suffixed: 100, both: 0 }) {
  return createGenerator({
    ...englishConfig,
    morphology: {
      ...morphology,
      suffixes: morphology.suffixes.filter((affix) => affix.written === written),
      templateWeights,
    },
  });
}

const sounds = (syllable: Syllable) =>
  [...syllable.onset, ...syllable.nucleus, ...syllable.coda].map(({ sound }) => sound);

/** The root's last syllable as stressed in the whole word, which the suffix can change. */
const rootFinal = ({ lexical }: Word) => lexical!.syllables[lexical!.rootSyllableStart + lexical!.root.length - 1];
const stressedHost = (word: Word) => rootFinal(word).stress !== undefined;

/** What the suffix became, read from the trace, the lexical form and the surface. */
function suffixShape(word: Word) {
  const suffix = word.trace!.morphology!.realization!.suffix!;
  const lexical = word.lexical!;
  const suffixStart = lexical.rootSyllableStart + lexical.root.length;
  return {
    allomorphIndex: suffix.allomorphIndex,
    resolvedPhonemes: suffix.resolved.phonemes,
    resolvedStress: suffix.resolved.syllables!.map(({ stress }) => stress),
    lexical: lexical.syllables.slice(suffixStart).map((syllable) => ({ stress: syllable.stress, sounds: sounds(syllable) })),
    surface: word.syllables.slice(-2).map((syllable) => ({ stress: syllable.stress, sounds: sounds(syllable) })),
  };
}

function expectedShape(vowel: "ɛ" | "ɔ", stressed: boolean) {
  return stressed
    ? {
      allomorphIndex: 0,
      resolvedPhonemes: ["ɚ", "i:"],
      resolvedStress: [undefined, undefined],
      lexical: [{ stress: undefined, sounds: ["ɚ"] }, { stress: undefined, sounds: ["i:"] }],
      surface: [{ stress: undefined, sounds: ["ɚ"] }, { stress: undefined, sounds: ["i:"] }],
    }
    : {
      allomorphIndex: null,
      resolvedPhonemes: [vowel, "r", "i:"],
      resolvedStress: ["secondary", undefined],
      lexical: [{ stress: "ˌ", sounds: [vowel, "r"] }, { stress: undefined, sounds: ["i:"] }],
      surface: [{ stress: "ˌ", sounds: [vowel, "r"] }, { stress: undefined, sounds: ["i:"] }],
    };
}

describe.each([
  ["ary", "ɛ"],
  ["ory", "ɔ"],
] as const)("-%s", (written, vowel) => {
  const generator = suffixGenerator(written);

  it("follows the stress of the root's final syllable on every word", () => {
    for (const templateWeights of [
      { bare: 0, prefixed: 0, suffixed: 100, both: 0 },
      { bare: 0, prefixed: 0, suffixed: 0, both: 100 },
    ]) {
      const sampler = suffixGenerator(written, templateWeights);
      for (let seed = 0; seed < 150; seed++) {
        const word = sampler.generateWord({ seed, trace: true });
        expect(word.trace?.morphology?.suffix).toBe(written);
        const lexical = word.lexical!;
        const suffixStart = lexical.rootSyllableStart + lexical.root.length;
        const boundary = [lexical.syllables[suffixStart - 1].stress, lexical.syllables[suffixStart].stress];
        expect({ word: word.written.clean, shape: suffixShape(word) })
          .toEqual({ word: word.written.clean, shape: expectedShape(vowel, stressedHost(word)) });
        // The main stress is never further back than in "military" (#631).
        expect(suffixStart - lexical.syllables.findIndex(({ stress }) => stress === "ˈ")).toBeLessThanOrEqual(2);
        // Never two stressed syllables across the root–suffix join.
        expect(boundary.filter((stress) => stress !== undefined)).toHaveLength(1);
      }
    }
  });

  it(`keeps /ˌ${vowel}r.i:/ after an unstressed final syllable of a polysyllabic root`, () => {
    const { word } = findExample(
      (candidate) => candidate.lexical!.root.length > 1 && rootFinal(candidate).stress === undefined,
      { generator, property: `-${written} after an unstressed root syllable`, limit: 50 },
    );
    expect(suffixShape(word)).toEqual(expectedShape(vowel, false));
    expect(word.pronunciation).toContain(`ˌ${vowel}r.i:`);
    expect(word.pronunciation).not.toContain("ɪr.i:");
  });

  it("reduces to /ɚ.i:/ after a primary-stressed monosyllabic root", () => {
    const { word } = findExample(
      (candidate) => candidate.lexical!.root.length === 1 && rootFinal(candidate).stress === "ˈ",
      { generator, property: `-${written} after a stressed monosyllable`, limit: 50, options: { syllableCount: 1 } },
    );
    expect(suffixShape(word)).toEqual(expectedShape(vowel, true));
    expect(word.pronunciation.endsWith(".ɚ.i:")).toBe(true);
  });

  it("reduces to /ɚ.i:/ after a secondary-stressed root syllable", () => {
    const { word } = findExample(
      (candidate) => rootFinal(candidate).stress === "ˌ",
      { generator, property: `-${written} after a secondary-stressed root syllable`, limit: 100 },
    );
    expect(suffixShape(word)).toEqual(expectedShape(vowel, true));
  });

  it("keeps its spelling for both pronunciations", () => {
    const unstressed = findExample((candidate) => !stressedHost(candidate),
      { generator, property: `-${written} after an unstressed root syllable`, limit: 50 }).word;
    const stressed = findExample(stressedHost,
      { generator, property: `-${written} after a stressed root syllable`, limit: 50 }).word;
    expect([unstressed, stressed].map((word) => word.written.clean.endsWith(written)))
      .toEqual([true, true]);
  });
});
