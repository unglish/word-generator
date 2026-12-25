import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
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
  it("follows the stress of the root's final syllable on every word", () => {
    const rootStresses = new Set<string | undefined>();
    for (const templateWeights of [
      { bare: 0, prefixed: 0, suffixed: 100, both: 0 },
      { bare: 0, prefixed: 0, suffixed: 0, both: 100 },
    ]) {
      const sampler = suffixGenerator(written, templateWeights);
      for (let seed = 0; seed < 150; seed++) {
        const word = sampler.generateWord({ seed, trace: true });
        expect(word.trace?.morphology?.suffix).toBe(written);
        const lexical = word.lexical!;
        const stressed = stressedHost(word);
        rootStresses.add(rootFinal(word).stress);
        const suffixStart = lexical.rootSyllableStart + lexical.root.length;
        const boundary = [lexical.syllables[suffixStart - 1].stress, lexical.syllables[suffixStart].stress];
        expect({ word: word.written.clean, shape: suffixShape(word) })
          .toEqual({ word: word.written.clean, shape: expectedShape(vowel, stressed) });
        expect(word.written.clean.endsWith(written), word.written.clean).toBe(true);
        expect(word.pronunciation.endsWith(stressed ? ".ɚ.i:" : `ˌ${vowel}r.i:`), word.pronunciation).toBe(true);
        // The main stress is never further back than in "military" (#631).
        expect(suffixStart - lexical.syllables.findIndex(({ stress }) => stress === "ˈ")).toBeLessThanOrEqual(2);
        // Never two stressed syllables across the root–suffix join.
        expect(boundary.filter((stress) => stress !== undefined)).toHaveLength(1);
      }
    }
    expect(rootStresses).toEqual(new Set(["ˈ", "ˌ", undefined]));
  });
});
