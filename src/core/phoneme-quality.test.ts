import { beforeAll, describe, expect, it } from "vitest";
import normalization from "../../data/cmu/phoneme-normalization.json";
import ordinaryBigrams from "../../data/cmu/ordinary/bigrams.json";
import ordinaryLengths from "../../data/cmu/ordinary/lengths.json";
import ordinaryPhonemes from "../../data/cmu/ordinary/phonemes.json";
import ordinaryTrigrams from "../../data/cmu/ordinary/trigrams.json";
import references from "../../evaluation/corpus/stage-references.json";
import { lexiconReference } from "../config/data/american/lexicon-reference.js";
import ngramThresholds from "../config/ngram-thresholds.json";
import thresholds from "../config/phoneme-thresholds.json";
import { createSeededRng, englishConfig, generateWord, generateWords } from "../index.js";
import type { Syllable, Word } from "../types.js";
import { compareUnits, meanKey, measureUnits, plainSound, sumOf, toPercentMap, totalVariationPct } from "./phoneme-quality.js";

type Counts = Record<string, number>;

const { seed, sampleSize, minCommonBaselinePct } = thresholds;

function add(counts: Counts, key: string | number): void {
  counts[key] = (counts[key] ?? 0) + 1;
}
const variation = (counts: Counts, reference: Counts) => totalVariationPct(compareUnits(counts, reference));
const soundsIn = (syllables: readonly Syllable[]) => syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);

describe("measures of how alike two sets of counts are", () => {
  it("count the letters of IPA as they are, without the puff of air and under their alias", () => {
    const plain = ["æ", "θ", "eɪ", "i:", "tʰ", "ʌ"].map((sound) => plainSound(sound, { "ʌ": "ə" }));
    expect(plain).toEqual(["æ", "θ", "eɪ", "i:", "t", "ə"]);
  });

  it("keep what only one side has", () => {
    const quality = measureUnits(compareUnits({ a: 60, b: 39, x: 1 }, { a: 60, b: 39, c: 1 }));
    expect(quality).toMatchObject({ missing: ["c"], missingPct: 1, extraPct: 1, totalVariationPct: 1 });
    expect(quality.jensenShannonBits).toBeGreaterThan(0);
    expect(quality.pearsonR).toBeLessThan(1);
    // A count of zero is no count.
    expect(measureUnits(compareUnits({ a: 60, b: 39, c: 0 }, { a: 60, b: 39, c: 1 })).missing).toEqual(["c"]);
  });

  it("go from nothing for the same shares to all for no key in common", () => {
    expect(measureUnits(compareUnits({ a: 2, b: 1 }, { a: 4, b: 2 }))).toMatchObject({ jensenShannonBits: 0, totalVariationPct: 0, pearsonR: 1 });
    expect(measureUnits(compareUnits({ x: 1 }, { y: 1 }))).toMatchObject({ jensenShannonBits: 1, missingPct: 100, extraPct: 100, totalVariationPct: 100 });
    expect(measureUnits(compareUnits({ a: 1, b: 1 }, { a: 1 })).jensenShannonBits).toBeCloseTo(0.31127812445913283, 12);
    expect(variation({ a: 70, b: 30 }, { a: 60, b: 40 })).toBeCloseTo(10);
    expect(meanKey({ 1: 3, 5: 1 })).toBe(2);
  });

  it.each([-1, NaN, Infinity])("refuse a count of %s", (a) => {
    expect(() => toPercentMap({ a })).toThrow("Counts must be finite and not negative.");
  });
});

/*
 * Quality gates on two samples of 200,000 words: bare roots, and finished words
 * with their affixes. Making the words takes nearly all the time, so every gate
 * that needs a large sample counts these two.
 */

/** Counts the sounds of the sample's words, and passes each word to `count`. */
function countSample(morphology: boolean, count: (word: Word) => void): Counts {
  const phonemes: Counts = {};
  const rand = createSeededRng(seed);
  for (let i = 0; i < sampleSize; i++) {
    const word = generateWord({ rand, morphology });
    for (const { sound } of soundsIn(word.syllables)) add(phonemes, plainSound(sound, normalization.generatedAliases));
    count(word);
  }
  return phonemes;
}

/** The row with the most of something, next to what a failure should name. */
const worstOf = <T>(rows: readonly T[], badness: (row: T) => number): T => rows.reduce((worst, row) => badness(row) > badness(worst) ? row : worst);

function expectPhonemesNear(counts: Counts, reference: Counts, limits: typeof thresholds.roots | typeof thresholds.finished): void {
  const units = compareUnits(counts, reference);
  const { extraPct, missing } = measureUnits(units);
  const common = units.filter(({ baselinePct }) => baselinePct >= minCommonBaselinePct)
    .map(({ unit, generatedPct, baselinePct }) => ({ unit, ratio: generatedPct / baselinePct, gap: Math.abs(generatedPct - baselinePct) }));
  const over = worstOf(common, ({ ratio }) => ratio);
  const under = worstOf(common, ({ ratio }) => -ratio);
  const furthest = worstOf(common, ({ gap }) => gap);

  expect(extraPct).toBeLessThanOrEqual(thresholds.maxGeneratedOnlyMassPct);
  expect(missing.length).toBeLessThanOrEqual(thresholds.maxCmuOnlyKeyCount);
  expect(totalVariationPct(units)).toBeLessThanOrEqual(limits.maxTotalVariationPct);
  expect(over.ratio, over.unit).toBeLessThanOrEqual(limits.maxOverRepresentation);
  expect(under.ratio, under.unit).toBeGreaterThanOrEqual(limits.minRepresentation);
  expect(furthest.gap, furthest.unit).toBeLessThanOrEqual(limits.maxAbsoluteGapPct);
}

it("holds the engine that the thresholds were measured on", () => {
  expect([thresholds.rootEngine, ngramThresholds.rootEngine]).toEqual([englishConfig.root.engine, englishConfig.root.engine]);
});

describe("bare roots", () => {
  const lengths: Counts = {};
  const codaLengths: Counts = {};
  const weakNuclei: Counts = {};
  let phonemes: Counts;

  beforeAll(() => {
    phonemes = countSample(false, ({ syllables }) => {
      add(lengths, `${soundsIn(syllables).length},${syllables.length}`);
      add(codaLengths, syllables[syllables.length - 1].coda.length);
      for (const { stress, nucleus } of syllables.length > 1 ? syllables : []) if (!stress) add(weakNuclei, nucleus[0].sound);
    });
  }, 10 * 60_000);

  it("match the reference's phonemes", () => {
    expectPhonemesNear(phonemes, references.roots.phonemes, thresholds.roots);
  });

  it("match the reference's final coda lengths", () => {
    expect(variation(codaLengths, references.roots.finalCodaLengths)).toBeLessThanOrEqual(thresholds.roots.maxRootFinalCodaTV);
  });

  it("match the reference's weak and full unstressed vowels", () => {
    const reference: Counts = {};
    for (const nuclei of Object.values(references.roots.nucleiByStress.unstressed)) {
      for (const [sound, count] of Object.entries(nuclei)) reference[sound] = (reference[sound] ?? 0) + count;
    }
    const shares = (counts: Counts) => {
      const { "ə": schwa = 0, "ɪ": kit = 0, "ɚ": letter = 0, "ɜ": fur = 0 } = toPercentMap(counts);
      return { weak: schwa + kit, full: 100 - schwa - kit - letter - fur };
    };
    const [actual, target] = [shares(weakNuclei), shares(reference)];
    expect(Math.abs(actual.weak - target.weak), "unstressed schwa + KIT gap").toBeLessThanOrEqual(thresholds.roots.maxUnstressedWeakVowelGapPct);
    expect(Math.abs(actual.full - target.full), "unstressed non-rhotic full-vowel gap").toBeLessThanOrEqual(thresholds.roots.maxUnstressedFullVowelGapPct);
  });

  it("have the phone and syllable counts they are fitted to", () => {
    const fitted = Object.fromEntries(Object.entries(lexiconReference.rootLengths).flatMap(([phones, masses]) =>
      Object.entries(masses).map(([syllables, mass]) => [`${phones},${syllables}`, mass])));
    // Leaves room for sampling and the attempt limit: the worst of 30 seeds is 0.87 at half this sample.
    expect(variation(lengths, fitted)).toBeLessThan(1.2);
  });

  it.each([[1, 1302], [2, 1304]])("of %i chosen syllables are as long as such roots in the dictionary", (syllableCount, ownSeed) => {
    const words = generateWords(10_000, { seed: ownSeed, syllableCount, morphology: false });
    const observed: Counts = {};
    for (const { syllables } of words) add(observed, soundsIn(syllables).length);
    const expected = Object.fromEntries(Object.entries(lexiconReference.rootLengths)
      .map(([phones, masses]) => [phones, Object.entries(masses).find(([syllables]) => Number(syllables) === syllableCount)?.[1] ?? 0]));
    expect(words.filter(({ syllables }) => syllables.length !== syllableCount)).toEqual([]);
    expect(variation(observed, expected)).toBeLessThan(2.5);
    const heavy = words.filter(({ syllables }) => syllables.length === 1 && syllables[0].coda.length >= 3);
    expect(heavy.length / words.length).toBeLessThan(0.1);
  });
});

describe("finished words", () => {
  const NGRAM_GATES_BLOCKING = process.env.NGRAM_GATES_BLOCKING !== undefined
    ? process.env.NGRAM_GATES_BLOCKING === "1"
    : process.env.STRICT_NGRAM_QUALITY !== "0";
  const MIN_OVERREP_CMU_FREQ = 0.001;
  const CATASTROPHIC_MAX_OVERREP = 25;

  const syllableCounts: Counts = {};
  const bigrams: Counts = {};
  const trigrams: Counts = {};
  const initialOnsets: Record<number, Counts> = { 2: {}, 3: {} };
  let [letters, withY, finalY] = [0, 0, 0];
  let phonemes: Counts;

  beforeAll(() => {
    phonemes = countSample(true, ({ syllables, written, lexical }) => {
      add(syllableCounts, syllables.length);
      const root = lexical?.root ?? [];
      if (root.length in initialOnsets) add(initialOnsets[root.length], root[0].onset.length);
      const text = written.clean.toLowerCase();
      letters += text.length;
      withY += Number(text.includes("y"));
      finalY += Number(text.endsWith("y"));
      for (let i = 0; i < text.length - 1; i++) add(bigrams, text.slice(i, i + 2));
      for (let i = 0; i < text.length - 2; i++) add(trigrams, text.slice(i, i + 3));
    });
  }, 10 * 60_000);

  it("match the phonemes of ordinary words", () => {
    expectPhonemesNear(phonemes, ordinaryPhonemes, thresholds.finished);
  });

  it("match the syllable counts of ordinary words", () => {
    expect(variation(syllableCounts, ordinaryLengths.syllables)).toBeLessThanOrEqual(thresholds.finished.maxFinishedSyllableTV);
    expect(Math.abs(meanKey(syllableCounts) - meanKey(ordinaryLengths.syllables))).toBeLessThanOrEqual(thresholds.finished.maxFinishedMeanSyllableGap);
  });

  it.each([2, 3] as const)("start %i-syllable roots with as many consonants as the reference (#461)", (size) => {
    expect(variation(initialOnsets[size], references.roots.initialOnsetLengths[size])).toBeLessThan(3.5);
  });

  it("average more than six letters, and often have a y (#63)", () => {
    expect(letters / sampleSize).toBeGreaterThan(6);
    expect(withY / sampleSize).toBeGreaterThanOrEqual(0.05);
    expect(finalY / sampleSize).toBeGreaterThanOrEqual(0.02);
  });

  // The limits in ngram-thresholds.json tighten over time. After a tuning fix,
  // measure five seeds (42/123/456/789/1337, 200,000 words each) and commit the
  // new worst ratios with a 10% margin.

  /** How often each n-gram above a share of the reference appears, next to its share there. */
  function ratios(counts: Counts, reference: Counts, minShare: number): { ngram: string; ratio: number }[] {
    const [total, referenceTotal] = [counts, reference].map((each) => sumOf(Object.values(each)));
    return Object.entries(reference).map(([ngram, count]) => ({ ngram, share: count / referenceTotal })).filter(({ share }) => share > minShare)
      .map(({ ngram, share }) => ({ ngram, ratio: (counts[ngram] ?? 0) / total / share }));
  }

  it("overuse no common bigram", () => {
    const worst = worstOf(ratios(bigrams, ordinaryBigrams, MIN_OVERREP_CMU_FREQ), ({ ratio }) => ratio);
    expect(worst.ratio, worst.ngram).toBeLessThanOrEqual(NGRAM_GATES_BLOCKING ? ngramThresholds.maxBigramOverRepresentation : CATASTROPHIC_MAX_OVERREP);
  });

  it("overuse no common trigram", () => {
    const own: Counts = ngramThresholds.fittedTrigramLimits;
    // Each spelling must clear its own cap. The largest fraction is closest to failing.
    const capOf = (ngram: string) => NGRAM_GATES_BLOCKING ? own[ngram] ?? ngramThresholds.maxTrigramOverRepresentation : CATASTROPHIC_MAX_OVERREP;
    const worst = worstOf(ratios(trigrams, ordinaryTrigrams, MIN_OVERREP_CMU_FREQ), ({ ngram, ratio }) => ratio / capOf(ngram));
    expect(worst.ratio, worst.ngram).toBeLessThanOrEqual(capOf(worst.ngram));
  });

  it.runIf(NGRAM_GATES_BLOCKING)("use every common bigram", () => {
    const reportOnly = new Set(ngramThresholds.reportOnlyUnderrepresentedBigrams);
    const gated = ratios(bigrams, ordinaryBigrams, ngramThresholds.minBigramBaselineFreq).filter(({ ngram }) => !reportOnly.has(ngram));
    const worst = worstOf(gated, ({ ratio }) => -ratio);
    expect(worst.ratio, worst.ngram).toBeGreaterThanOrEqual(ngramThresholds.minBigramRepresentation);
  });

  // Off by default: the rarest common trigram can have so few hits that it
  // varies between seeds by more than the margin.
  it.runIf(process.env.NGRAM_TRIGRAM_UNDERREP_BLOCKING === "1")("use every common trigram", () => {
    const worst = worstOf(ratios(trigrams, ordinaryTrigrams, ngramThresholds.minTrigramBaselineFreq), ({ ratio }) => -ratio);
    expect(worst.ratio, worst.ngram).toBeGreaterThanOrEqual(ngramThresholds.minTrigramRepresentation);
  });
});
