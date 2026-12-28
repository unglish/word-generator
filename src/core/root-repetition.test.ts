import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWord } from "../index.js";
import type { Syllable } from "../types.js";
import { weightMatchingCoda } from "./root-repetition.js";
import { withStageDraws } from "../test-support/stage-stream-probe.js";

function hasNucleusTriple(syllables: readonly Syllable[]): boolean {
  return syllables.some(({ nucleus }, index) => {
    const sound = nucleus[0]?.sound;
    return sound !== undefined
      && sound === syllables[index - 1]?.nucleus[0]?.sound
      && sound === syllables[index - 2]?.nucleus[0]?.sound;
  });
}

describe("root repetition weights", () => {
  it("lowers the matching coda odds while preserving the protected probability", () => {
    const options: [string, number][] = [["l", 20], ["n", 30], ["r", 50]];
    const result = weightMatchingCoda(
      options, (sound) => sound, { sound: "l", multiplier: 0.25 }, new Set(["r"]),
    );
    expect(result).toEqual([["l", 5], ["n", 30], ["r", 35]]);
    const preservedMatch = weightMatchingCoda(
      options, (sound) => sound, { sound: "l", multiplier: 0.25 }, new Set(["l", "r"]),
    );
    expect(preservedMatch).toEqual(result);
    expect(options).toEqual([["l", 20], ["n", 30], ["r", 50]]);
  });

  it("validates custom weights and coda sounds", () => {
    expect(() => createGenerator({ ...englishConfig, root: { ...englishConfig.root, rootRepetition: { tripleNucleusMultiplier: 0 } } }))
      .toThrow(/rootRepetition.tripleNucleusMultiplier/);
    expect(() => createGenerator({ ...englishConfig, root: { ...englishConfig.root, rootRepetition: { matchingCodaOverrides: { l: NaN } } } }))
      .toThrow(/rootRepetition.matchingCodaOverrides.l/);
    expect(() => createGenerator({ ...englishConfig, root: { ...englishConfig.root, rootRepetition: { preserveCodaInitials: ["æ"] } } }))
      .toThrow(/rootRepetition.preserveCodaInitials/);
  });

  it("draws the same vowel three times running less often than without the penalty", () => {
    const triples = (tripleNucleusMultiplier: number) => createGenerator({
      ...englishConfig,
      root: { ...englishConfig.root, rootRepetition: { ...englishConfig.root.rootRepetition, tripleNucleusMultiplier } },
    }).generateWords(1_000, { seed: 1, syllableCount: 5, morphology: false })
      .filter(({ lexical }) => hasNucleusTriple(lexical!.root)).length;
    const [weighted, plain] = [englishConfig.root.rootRepetition!.tripleNucleusMultiplier!, 1].map(triples);
    expect(plain).toBeGreaterThan(0);
    expect(weighted).toBeLessThan(0.7 * plain);
  });

  it("leaves lexical words and stage draws identical when only reduction changes", () => {
    const withoutReductionPenalty = createGenerator({
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        rootRepetition: { ...englishConfig.pronunciation.rootRepetition, tripleReductionMultiplier: 1 },
      },
    });
    const options = { syllableCount: 5, morphology: false };
    const ordinaryRand = createSeededRng(497);
    const weightedRand = createSeededRng(497);
    let triplesBroken = 0;
    for (let index = 0; index < 1_500; index++) {
      const { value: ordinary, draws: ordinaryDraws } = withStageDraws(() => withoutReductionPenalty.generateWord({ ...options, rand: ordinaryRand }));
      const { value: weighted, draws: weightedDraws } = withStageDraws(() => generateWord({ ...options, rand: weightedRand }));
      expect(weighted.written).toEqual(ordinary.written);
      expect(weighted.lexical).toEqual(ordinary.lexical);
      // The multiplier changes each reduction roll's odds, not the number of rolls.
      expect(weightedDraws, `word ${index}`).toEqual(ordinaryDraws);
      if (hasNucleusTriple(ordinary.syllables) && !hasNucleusTriple(weighted.syllables)) {
        triplesBroken++;
      }
    }
    expect(triplesBroken).toBeGreaterThan(0);
  });
});
