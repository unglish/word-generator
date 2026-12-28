import { describe, it, expect, beforeAll } from "vitest";
import { wordToArpabet } from "./ipa-to-arpabet.js";
import { scoreArpabetWords, BatchScoreResult } from "./score.js";
import { englishConfig, generateWord } from "../index.js";
import englishBaseline from "./english-baseline.json";

// ---------------------------------------------------------------------------
// Test-only helper: generate N words, convert to ARPABET, score the batch.
// Lives here (not in score.ts) to keep the scorer free of generator deps.
// ---------------------------------------------------------------------------

function generateAndScore(count: number, seed: number): BatchScoreResult {
  const arpabetWords: string[] = [];
  for (let i = 0; i < count; i++) {
    const word = generateWord({ seed: seed + i });
    const arpabet = wordToArpabet(word);
    if (arpabet.trim()) arpabetWords.push(arpabet);
  }
  return scoreArpabetWords(arpabetWords);
}

// ---------------------------------------------------------------------------
// Thresholds
//
// Based on full CMU dictionary baseline (123,892 words).
// English per-bigram: mean -3.89, median -3.84, min -7.92, max -2.37
// ---------------------------------------------------------------------------

/** Words scored. The mean of any 5,000 words lies within 0.02 of the mean of 135,000. */
const SAMPLE_SIZE = 5_000;

/** The worst of 135,000 generated words scores -7.7. Shuffling the sounds of 1% of the sample gives a word below -9. */
const PER_BIGRAM_MIN_FLOOR = -8.5;

/** Shuffling the sounds of 20% of the words lowers the mean by 0.4. */
const REGRESSION_TOLERANCE = 0.25;

// The table of sounds is compared with a second one in `phonology/identity.test.ts`.
it("converts every sound of a word to ARPABET, aspirated or not", () => {
  const phones = (...sounds: string[]) => sounds.map((name) => englishConfig.phonology.phonemes.find(({ sound }) => sound === name)!);
  const word = generateWord({ seed: 1 });
  word.syllables = [
    { onset: [{ ...phones("p")[0], aspirated: true }, ...phones("r")], nucleus: phones("aɪ"), coda: [] },
    { onset: phones("v"), nucleus: phones("ə"), coda: phones("t", "s") },
  ];
  expect(wordToArpabet(word)).toBe("P R AY V AH T S");
});

// ---------------------------------------------------------------------------
// Scorer unit tests (deterministic, no generation)
// ---------------------------------------------------------------------------

describe("ARPABET scorer", () => {
  it("scores common English words higher than implausible sequences", () => {
    const common = scoreArpabetWords(["K AE T", "D AO G", "S T R IY T"]);   // cat, dog, street
    const weird  = scoreArpabetWords(["NG TH ZH", "ZH P TH", "P F K T"]);   // nonsense clusters

    const commonMean = common.perBigram.mean;
    const weirdMean  = weird.perBigram.mean;

    expect(commonMean).toBeGreaterThan(weirdMean);
    // Pairs that English lacks still count for something, so no score is minus infinity.
    for (const { perBigram } of weird.words) expect(Number.isFinite(perBigram)).toBe(true);
  });

  it("handles empty input gracefully", () => {
    const result = scoreArpabetWords([]);
    expect(result.words).toHaveLength(0);
    expect(result.total.mean).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Phonotactic quality gates
// ---------------------------------------------------------------------------

describe("phonotactic quality gates", () => {
  let generated: BatchScoreResult;

  beforeAll(() => {
    generated = generateAndScore(SAMPLE_SIZE, 42);
  });

  it("per-bigram gap has not regressed from recorded baseline", () => {
    const gap = englishBaseline.scores.perBigram.mean - generated.perBigram.mean;
    const baselineGap = englishBaseline.generatedBaseline.gap;

    console.log(`\n📊 Generated: per-bigram mean=${generated.perBigram.mean.toFixed(2)} median=${generated.perBigram.median.toFixed(2)} n=${generated.words.length}`);
    console.log(`🔒 Regression check: current gap=${gap.toFixed(2)}, baseline gap=${baselineGap}, tolerance=${REGRESSION_TOLERANCE}`);

    expect(gap).toBeLessThan(baselineGap + REGRESSION_TOLERANCE);
  });

  it("no generated word has catastrophically low per-bigram score", () => {
    console.log(`\n📊 Min per-bigram: ${generated.perBigram.min.toFixed(2)} (English min: ${englishBaseline.scores.perBigram.min}, floor: ${PER_BIGRAM_MIN_FLOOR})`);
    expect(generated.perBigram.min).toBeGreaterThan(PER_BIGRAM_MIN_FLOOR);
  });
});
