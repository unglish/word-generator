import { beforeAll, describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import { createSeededRng } from "../utils/random.js";
import normalization from "../../data/cmu/phoneme-normalization.json";
import ordinaryLengths from "../../data/cmu/ordinary/lengths.json";
import ordinaryBigrams from "../../data/cmu/ordinary/bigrams.json";
import ordinaryPhonemes from "../../data/cmu/ordinary/phonemes.json";
import ordinaryTrigrams from "../../data/cmu/ordinary/trigrams.json";
import references from "../../evaluation/corpus/stage-references.json";
import { lexiconReference } from "../config/data/american/lexicon-reference.js";
import ngramThresholds from "../config/ngram-thresholds.json";
import thresholds from "../config/phoneme-thresholds.json";
import type { Word } from "../types.js";
import { lengthTotalVariationPct, meanSyllableGap } from "./stage-quality.js";
import { computePhonemeQualityMetrics } from "./phoneme-quality.js";
import { countNormalizedPhonemes } from "./phoneme-normalization.js";

/**
 * Quality gates on two samples of 200,000 words: bare roots, and finished words
 * with their affixes. Making the words takes nearly all the time, so every gate
 * that needs a large sample counts these two.
 */
const { seed, sampleSize, minCommonBaselinePct, rootEngine } = thresholds;
// Run against the engine named by the calibration, including before a default switch.
const { generateWord } = createGenerator({ ...englishConfig, root: { ...englishConfig.root, engine: rootEngine } });

type Counts = Record<string, number>;

function add(counts: Counts, key: string | number): void {
  counts[key] = (counts[key] ?? 0) + 1;
}

/** Counts the sounds of the sample's words, and passes each word to `count`. */
function countSample(morphology: boolean, count: (word: Word) => void) {
  const rand = createSeededRng(seed);
  function* sample() {
    for (let i = 0; i < sampleSize; i++) {
      const word = generateWord({ rand, morphology });
      count(word);
      yield word;
    }
  }
  return countNormalizedPhonemes(sample(), normalization);
}

function expectPhonemesNear(
  { counts, losses }: ReturnType<typeof countNormalizedPhonemes>,
  reference: Counts,
  limits: typeof thresholds.roots | typeof thresholds.finished,
): void {
  const metrics = computePhonemeQualityMetrics(counts, reference, minCommonBaselinePct);
  const [over] = metrics.topOverRepresented;
  const [under] = metrics.topUnderRepresented;
  const [gap] = metrics.topAbsoluteGap;

  expect(losses).toEqual({});
  expect(metrics.nonCmuMassPct).toBeLessThanOrEqual(thresholds.maxGeneratedOnlyMassPct);
  expect(metrics.cmuOnlyKeyCount).toBeLessThanOrEqual(thresholds.maxCmuOnlyKeyCount);
  expect(metrics.totalVariationPct).toBeLessThanOrEqual(limits.maxTotalVariationPct);
  expect(over.ratio, over.phoneme).toBeLessThanOrEqual(limits.maxOverRepresentation);
  expect(under.ratio, under.phoneme).toBeGreaterThanOrEqual(limits.minRepresentation);
  expect(gap.absGapPct, gap.phoneme).toBeLessThanOrEqual(limits.maxAbsoluteGapPct);
}

function unstressedVowelShares(counts: Readonly<Record<string, number>>) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const weak = (counts["ə"] ?? 0) + (counts["ɪ"] ?? 0);
  const rhotic = (counts["ɚ"] ?? 0) + (counts["ɜ"] ?? 0);
  return { weak: 100 * weak / total, full: 100 * (total - weak - rhotic) / total };
}

const cmuUnstressed: Record<string, number> = {};
for (const position of ["initial", "medial", "final"] as const) {
  for (const [sound, count] of Object.entries(references.roots.nucleiByStress.unstressed[position])) {
    cmuUnstressed[sound] = (cmuUnstressed[sound] ?? 0) + count;
  }
}

const NGRAM_GATES_BLOCKING = process.env.NGRAM_GATES_BLOCKING !== undefined
  ? process.env.NGRAM_GATES_BLOCKING === "1"
  : process.env.STRICT_NGRAM_QUALITY !== "0";
const MIN_OVERREP_CMU_FREQ = 0.001;
const CATASTROPHIC_MAX_OVERREP = 25;

/** How often each n-gram above a share of the reference appears, next to its share there. */
function ratios(counts: Counts, reference: Counts, minShare: number): { ngram: string; ratio: number }[] {
  const sum = (values: Counts) => Object.values(values).reduce((total, count) => total + count, 0);
  const [total, referenceTotal] = [sum(counts), sum(reference)];
  return Object.entries(reference)
    .map(([ngram, count]) => ({ ngram, share: count / referenceTotal }))
    .filter(({ share }) => share > minShare)
    .map(({ ngram, share }) => ({ ngram, ratio: (counts[ngram] ?? 0) / total / share }));
}

describe("bare roots", () => {
  const lengths: Counts = {};
  const codaLengths: Counts = {};
  const unstressedNuclei: Counts = {};
  let phonemes: ReturnType<typeof countNormalizedPhonemes>;

  beforeAll(() => {
    phonemes = countSample(false, ({ syllables }) => {
      const phones = syllables.reduce((total, { onset, nucleus, coda }) => total + onset.length + nucleus.length + coda.length, 0);
      add(lengths, `${phones},${syllables.length}`);
      add(codaLengths, syllables.at(-1)!.coda.length);
      if (syllables.length === 1) return;
      for (const { stress, nucleus } of syllables) {
        if (!stress) for (const { sound } of nucleus) add(unstressedNuclei, sound);
      }
    });
  }, 10 * 60_000);

  it("match the reference's phonemes", () => {
    expectPhonemesNear(phonemes, references.roots.phonemes, thresholds.roots);
  });

  it("match the reference's final coda lengths", () => {
    expect(lengthTotalVariationPct(codaLengths, references.roots.finalCodaLengths))
      .toBeLessThanOrEqual(thresholds.roots.maxRootFinalCodaTV);
  });

  it("match the reference's weak and full unstressed vowels", () => {
    const actual = unstressedVowelShares(unstressedNuclei);
    const target = unstressedVowelShares(cmuUnstressed);
    expect(Math.abs(actual.weak - target.weak), "unstressed schwa + KIT gap")
      .toBeLessThanOrEqual(thresholds.roots.maxUnstressedWeakVowelGapPct);
    expect(Math.abs(actual.full - target.full), "unstressed non-rhotic full-vowel gap")
      .toBeLessThanOrEqual(thresholds.roots.maxUnstressedFullVowelGapPct);
  });

  it("have the phone and syllable counts they are fitted to", () => {
    const fitted: Counts = {};
    for (const [phones, masses] of Object.entries(lexiconReference.rootLengths)) {
      for (const [syllables, mass] of Object.entries(masses)) fitted[`${phones},${syllables}`] = mass;
    }
    // Leaves room for sampling and the attempt limit: the worst of 30 seeds is 0.87 at half this sample.
    expect(lengthTotalVariationPct(lengths, fitted)).toBeLessThan(1.2);
  });
});

describe("finished words", () => {
  const syllableCounts: Counts = {};
  const bigrams: Counts = {};
  const trigrams: Counts = {};
  const initialOnsets: Record<number, Counts> = { 2: {}, 3: {} };
  let [letters, withY, finalY] = [0, 0, 0];
  let phonemes: ReturnType<typeof countNormalizedPhonemes>;

  beforeAll(() => {
    phonemes = countSample(true, ({ syllables, written, lexical }) => {
      add(syllableCounts, syllables.length);
      const root = lexical!.root;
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
    expect(lengthTotalVariationPct(syllableCounts, ordinaryLengths.syllables))
      .toBeLessThanOrEqual(thresholds.finished.maxFinishedSyllableTV);
    expect(meanSyllableGap(syllableCounts, ordinaryLengths.syllables))
      .toBeLessThanOrEqual(thresholds.finished.maxFinishedMeanSyllableGap);
  });

  it.each([2, 3] as const)("start %i-syllable roots with as many consonants as the reference (#461)", (size) => {
    expect(lengthTotalVariationPct(initialOnsets[size], references.roots.initialOnsetLengths[size])).toBeLessThan(3.5);
  });

  it("average more than six letters, and often have a y (#63)", () => {
    expect(letters / sampleSize).toBeGreaterThan(6);
    expect(withY / sampleSize).toBeGreaterThanOrEqual(0.05);
    expect(finalY / sampleSize).toBeGreaterThanOrEqual(0.02);
  });

  // The limits in ngram-thresholds.json tighten over time. After a tuning fix,
  // measure five seeds (42/123/456/789/1337, 200,000 words each) and commit the
  // new worst ratios with a 10% margin.

  it("overuse no common bigram", () => {
    const [worst] = ratios(bigrams, ordinaryBigrams, MIN_OVERREP_CMU_FREQ).sort((a, b) => b.ratio - a.ratio);
    expect(worst.ratio, worst.ngram)
      .toBeLessThanOrEqual(NGRAM_GATES_BLOCKING ? ngramThresholds.maxBigramOverRepresentation : CATASTROPHIC_MAX_OVERREP);
  });

  it("overuse no common trigram", () => {
    const own: Counts = ngramThresholds.fittedTrigramLimits;
    // Each spelling must clear its own cap. The largest fraction is closest to failing.
    const [worst] = ratios(trigrams, ordinaryTrigrams, MIN_OVERREP_CMU_FREQ)
      .map(({ ngram, ratio }) => ({
        ngram, ratio,
        cap: NGRAM_GATES_BLOCKING ? own[ngram] ?? ngramThresholds.maxTrigramOverRepresentation : CATASTROPHIC_MAX_OVERREP,
      }))
      .sort((a, b) => b.ratio / b.cap - a.ratio / a.cap);
    expect(worst.ratio, worst.ngram).toBeLessThanOrEqual(worst.cap);
  });

  it.runIf(NGRAM_GATES_BLOCKING)("use every common bigram", () => {
    const reportOnly = new Set(ngramThresholds.reportOnlyUnderrepresentedBigrams);
    const [worst] = ratios(bigrams, ordinaryBigrams, ngramThresholds.minBigramBaselineFreq)
      .filter(({ ngram }) => !reportOnly.has(ngram))
      .sort((a, b) => a.ratio - b.ratio);
    expect(worst.ratio, worst.ngram).toBeGreaterThanOrEqual(ngramThresholds.minBigramRepresentation);
  });

  // Off by default: the rarest common trigram can have so few hits that it
  // varies between seeds by more than the margin.
  it.runIf(process.env.NGRAM_TRIGRAM_UNDERREP_BLOCKING === "1")("use every common trigram", () => {
    const [worst] = ratios(trigrams, ordinaryTrigrams, ngramThresholds.minTrigramBaselineFreq).sort((a, b) => a.ratio - b.ratio);
    expect(worst.ratio, worst.ngram).toBeGreaterThanOrEqual(ngramThresholds.minTrigramRepresentation);
  });
});
