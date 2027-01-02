import { describe, expect, it } from "vitest";
import type { Affix, LanguageConfig } from "../config/language.js";
import { createGenerator, createSeededRng, englishConfig, generateWord, generateWords } from "../index.js";
import { cvLanguage } from "../test-support/cv-language.js";
import type { Syllable, Word } from "../types.js";
import type { WordTrace } from "./trace.js";

const SEEDS = Array.from({ length: 300 }, (_, seed) => seed);
const { morphology, root, spelling, phonology } = englishConfig;
if (!morphology) throw new Error("English has affixes.");

const onlySuffix = (suffix: Affix): LanguageConfig => ({
  ...englishConfig, morphology: { ...morphology, prefixes: [], suffixes: [suffix], fittedSuffixes: undefined, templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 }, templateWeightsByRootSyllables: undefined },
});
const countSounds = (syllables: readonly Syllable[]) => syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]).length;
const tracesOf = (words: readonly Word[]) => words.flatMap(({ trace }) => trace ?? []);

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) Object.values(Object.freeze(value)).forEach(deepFreeze);
  return value;
}

describe("batches", () => {
  it("are the words that one random stream gives one by one, for any config", () => {
    for (const config of [englishConfig, cvLanguage()]) {
      const generator = createGenerator(config);
      const rand = createSeededRng(42);
      const oneByOne = Array.from({ length: 50 }, () => generator.generateWord({ rand }));
      expect(generator.generateWords(50, { seed: 42 })).toEqual(oneByOne);
      expect(generator.generateWords(50, { seed: 99 })).not.toEqual(oneByOne);
    }
    expect(generateWords(0, { seed: 42 })).toEqual([]);
  });

  it.each([1.5, NaN, Infinity, -1, 1_000_001])("cannot have %s words", (count) => {
    expect(() => generateWords(count)).toThrow(new RangeError("count must be a whole number from 0 to 1000000."));
  });
});

describe("options", () => {
  it("use a custom rand before a seed", () => {
    expect(generateWord({ rand: createSeededRng(99), seed: 42 })).toEqual(generateWord({ seed: 99 }));
  });

  it.each([1.5, NaN, Infinity, 0.5, -1, 8])("refuse %s syllables", (syllableCount) => {
    const message = "options.syllableCount must be a whole number from 1 to 7.";
    expect(() => generateWord({ syllableCount })).toThrow(new RangeError(message));
    expect(() => generateWords(1, { syllableCount })).toThrow(new RangeError(message));
  });

  it("leave the length open for 0 syllables", () => {
    expect(generateWord({ syllableCount: 0, seed: 42 })).toEqual(generateWord({ seed: 42 }));
  });

  it("may be an array index, so that generateWord works as a callback", () => {
    const words: unknown = Reflect.apply(Array.prototype.map, [1, 2, 3], [generateWord]);
    const word = { written: { clean: expect.stringMatching(/\S/) } };
    expect(words).toMatchObject([word, word, word]);
  });

  it("count the syllables of the root, before its affixes", () => {
    const affixed = [1, 2, 3, 4, 5, 6, 7].map((syllableCount) => {
      const words = SEEDS.slice(0, 40).map((seed) => generateWord({ seed, syllableCount, trace: true }));
      for (const { trace, lexical, syllables } of words) {
        expect([trace?.syllableCount, trace?.syllablePlans.length, lexical?.root.length]).toEqual([syllableCount, syllableCount, syllableCount]);
        expect(syllables.length).toBeGreaterThanOrEqual(syllableCount);
      }
      const bare = words.filter(({ trace }) => trace?.morphology?.template === "bare");
      expect(new Set(bare.map(({ syllables }) => syllables.length))).toEqual(new Set([syllableCount]));
      return words.length - bare.length;
    });
    expect(affixed[0]).toBeGreaterThan(affixed[6]);
  });
});

describe("a generator", () => {
  it("never changes its config", () => {
    const frozen = createGenerator(deepFreeze(structuredClone(englishConfig)));
    for (const seed of SEEDS) expect(frozen.generateWord({ seed, trace: true })).toEqual(generateWord({ seed, trace: true }));
  });

  it("gives a seed the same word, whatever it or another generator made before", () => {
    const ing = morphology.suffixes.find(({ written }) => written === "ing");
    const configs = [englishConfig, onlySuffix(ing ?? morphology.suffixes[0])];
    const seeds = SEEDS.slice(0, 20);
    const alone = configs.map((config) => seeds.map((seed) => createGenerator(config).generateWord({ seed, trace: true })));
    const [plain, suffixed] = configs.map(createGenerator);
    for (const seed of seeds.reverse()) {
      expect(plain.generateWord({ seed, trace: true })).toEqual(alone[0][seed]);
      expect(suffixed.generateWord({ seed, trace: true })).toEqual(alone[1][seed]);
    }
  });

  it("does not see what a caller does to an earlier word", () => {
    // A copy, so that an edit that did reach the config would not reach other tests.
    const generator = createGenerator(structuredClone(englishConfig));
    const expected = generateWords(300, { seed: 1, trace: true });
    const rand = createSeededRng(1);
    const made = expected.map(() => {
      const word = generator.generateWord({ rand, trace: true });
      const copy = structuredClone(word);
      for (const syllables of [word.syllables, word.lexical?.syllables ?? [], word.lexical?.root ?? []]) {
        for (const { onset, nucleus, coda } of syllables.splice(0)) for (const part of [onset, nucleus, coda]) part.length = 0;
      }
      return copy;
    });
    expect(made).toEqual(expected);
  });

  it("does not see what a caller does to the sounds of an earlier word", () => {
    const generator = createGenerator(structuredClone(englishConfig));
    const [word] = generator.generateWords(1, { seed: 42 });
    const before = structuredClone(word.lexical);
    for (const { nucleus: [vowel] } of word.syllables) {
      vowel.sound = "X";
      if (vowel.nucleusWordPosition) vowel.nucleusWordPosition.medial = 0;
    }
    expect(word.lexical).toEqual(before);
    expect(generator.generateWord({ seed: 42 })).toEqual(generateWord({ seed: 42 }));
  });

  it("draws the same root whatever its affix costs in sounds, syllables and letters", () => {
    const short: Affix = { written: "s", sounds: { consonants: ["z"] }, stressEffect: { kind: "none" }, frequency: 1 };
    const long: Affix = { ...short, written: "nanananananana", sounds: Array.from({ length: 3 }, () => ({ onset: [], nucleus: ["ɑ"], coda: ["n"] })) };
    const [withShort, withLong] = [short, long].map((suffix) => createGenerator(onlySuffix(suffix)));
    const ofRoot = ({ stages, graphemeSelections, selection, syllablePlans, targetPhonemeCount }: WordTrace) => ({
      stages: stages.slice(0, stages.findIndex(({ name }) => name === "assembleMorphology")), graphemeSelections, selection, syllablePlans, targetPhonemeCount,
    });
    for (const seed of SEEDS.slice(0, 64)) {
      const [a, b] = [withShort, withLong].map(({ generateWord }) => generateWord({ seed, trace: true }));
      expect(tracesOf([b]).map(ofRoot)).toEqual(tracesOf([a]).map(ofRoot));
      expect(b.lexical?.root).toEqual(a.lexical?.root);
      expect(b.syllables).toHaveLength(a.syllables.length + 3);
    }
  });

  it("draws and spells roots from its config's own tables", () => {
    if (root.engine !== "joint-rime-onset" || spelling?.writer !== "fitted-pair-trigram") throw new Error("English is fitted.");
    const { onsetByPos } = root.fittedRoots;
    const withoutS = (onsets: typeof onsetByPos.mono) => onsets.filter(({ outcome }) => !outcome.startsWith("s"));
    const { bigrams } = spelling.fittedSpellings;
    const noS = { ...onsetByPos, mono: withoutS(onsetByPos.mono), init: withoutS(onsetByPos.init) };
    const szPairs = bigrams.pairs.map((pair) => pair.replace(/^sh /, "sz "));
    const words = (config: LanguageConfig) => createGenerator(config).generateWords(500, { seed: 1, morphology: false });
    const startsWithS = ({ syllables }: Word) => syllables[0].onset[0]?.sound === "s";
    const hasSz = ({ written }: Word) => written.clean.includes("sz");
    expect([words(englishConfig).some(startsWithS), words(englishConfig).some(hasSz)]).toEqual([true, false]);
    expect(words({ ...englishConfig, root: { ...root, fittedRoots: { ...root.fittedRoots, onsetByPos: noS } } }).some(startsWithS)).toBe(false);
    expect(words({ ...englishConfig, spelling: { ...spelling, fittedSpellings: { ...spelling.fittedSpellings, bigrams: { ...bigrams, pairs: szPairs } } } }).some(hasSz)).toBe(true);
  });

  it("works without a sound that the dictionary has", () => {
    const withoutH = createGenerator({ ...englishConfig, phonology: { ...phonology, phonemes: phonology.phonemes.filter(({ sound }) => sound !== "h") } });
    expect(withoutH.generateWords(500, { seed: 3, morphology: false }).filter(({ pronunciation }) => pronunciation.includes("h"))).toEqual([]);
  });
});

describe("the search for a root", () => {
  /** What a traced bare word's search should have done with the roots it drew, and what it did. */
  function search({ trace, lexical }: Word) {
    if (!trace?.selection || !lexical) throw new Error("A traced word has its search.");
    const { accepted, selectedAttempt, sizes } = trace.selection;
    const distances = sizes.map(({ phonemes }) => Math.abs(phonemes - trace.targetPhonemeCount));
    const nearest = Math.min(...distances);
    const first = distances.indexOf(nearest);
    return {
      accepted, drawn: sizes.length, varied: new Set(distances).size > 1,
      done: { accepted, selectedAttempt, drawn: sizes.length, size: { syllables: lexical.root.length, phonemes: countSounds(lexical.root) } },
      expected: { accepted: nearest === 0, selectedAttempt: first, drawn: nearest === 0 ? first + 1 : 20, size: sizes[first] },
    };
  }

  it("stops at the first one with the planned number of sounds, or keeps the first of the nearest in 20", () => {
    // Long roots that lose a sound at every join that allows it often miss the plan.
    const config: LanguageConfig = {
      ...englishConfig, rootLengths: { 17: { 4: 1 } },
      phonology: { ...phonology, sonority: phonology.sonority && { ...phonology.sonority, equalSonorityDrop: 100, risingCodaDrop: 100 } },
    };
    const searches = createGenerator(config).generateWords(500, { seed: 1, morphology: false, trace: true }).map(search);
    expect(searches.map(({ done }) => done)).toEqual(searches.map(({ expected }) => expected));
    expect(searches.filter(({ accepted }) => accepted).length).toBeGreaterThan(100);
    expect(searches.filter(({ accepted, varied }) => !accepted && varied).length).toBeGreaterThan(100);
  });

  it("draws fewer than three roots a word", () => {
    const searches = generateWords(1_000, { seed: 192837, morphology: false, trace: true }).map(search);
    expect(searches.map(({ done }) => done)).toEqual(searches.map(({ expected }) => expected));
    expect(searches.reduce((sum, { drawn }) => sum + drawn, 0) / 1_000).toBeLessThan(3);
  });
});
