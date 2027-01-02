import { describe, expect, it } from "vitest";
import { generateWord } from "../index.js";
import { SEGMENTS, type Word } from "../types.js";
import englishBaseline from "./english-baseline.json" with { type: "json" };
import { ipaToArpabet } from "./ipa-to-arpabet.js";
import { scoreArpabetWords } from "./score.js";

const toArpabet = ({ syllables }: Pick<Word, "syllables">): string => syllables.flatMap((syllable) =>
  SEGMENTS.flatMap((segment) => syllable[segment].flatMap(({ sound }) => ipaToArpabet(sound) ?? []))).join(" ");

it("gives each sound its dictionary symbol, with or without a puff of air", () => {
  expect(["pʰ", "r", "aɪ", "v", "ə", "t", "s", "ɚ", "tʃ"].map(ipaToArpabet)).toEqual(["P", "R", "AY", "V", "AH", "T", "S", "ER", "CH"]);
  expect(ipaToArpabet("?")).toBeUndefined();
});

it("has a symbol for every sound of a generated word", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { syllables } = generateWord({ seed });
    expect(toArpabet({ syllables }).split(" ")).toHaveLength(syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]).length);
  }
});

describe("the dictionary score", () => {
  it("is higher for common English words than for impossible ones, and never infinite", () => {
    const common = scoreArpabetWords(["K AE T", "D AO G", "S T R IY T"]); // cat, dog, street
    const weird = scoreArpabetWords(["NG TH ZH", "ZH P TH", "P F K T"]);
    expect(common.perBigram.mean).toBeGreaterThan(weird.perBigram.mean);
    expect(weird.words.map(({ perBigram }) => Number.isFinite(perBigram))).toEqual([true, true, true]);
  });

  it("is zero for no words", () => {
    expect(scoreArpabetWords([])).toEqual({ words: [], total: { mean: 0, min: 0, median: 0 }, perBigram: { mean: 0, min: 0, median: 0 } });
  });
});

// The full CMU dictionary (123,892 words) has a mean of -3.89 and a minimum of -7.92 for each pair of sounds.
describe("generated words", () => {
  /** The mean of any 5,000 words lies within 0.02 of the mean of 135,000. */
  const words = Array.from({ length: 5_000 }, (_, i) => toArpabet(generateWord({ seed: 42 + i }))).filter(Boolean);
  const { perBigram } = scoreArpabetWords(words);

  it("score about as far below the dictionary as the recorded baseline", () => {
    // Shuffling the sounds of 20% of the words lowers the mean by 0.4.
    expect(englishBaseline.scores.perBigram.mean - perBigram.mean).toBeLessThan(englishBaseline.generatedBaseline.gap + 0.25);
  });

  it("have no sounds that English would never put together", () => {
    // The worst of 135,000 generated words scores -7.7. Shuffling the sounds of 1% of the sample gives a word below -9.
    expect(perBigram.min).toBeGreaterThan(-8.5);
  });
});
