import { describe, expect, it, vi } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import type { LanguageConfig, RootVowelPairs } from "../config/language.js";
import type { WordTrace } from "./trace.js";
import { buildSecondVowelFactors, PRIOR_VOWEL_PAIRS } from "./engines/vowel-pairs.js";
import type { FittedStressTable } from "./fitted-stress-data.js";
import { prepareFittedStress } from "./fitted-stress.js";
import { sampleVowelPairs } from "./shape-planner.js";

const limits = { maxOnsetLength: 3, maxCodaLength: 4 };
const edges = { initialOnsetLength: 1, finalCodaLength: 1 };

/** English with one table row for the given root shape, and no guard on the boundaries it leaves out. */
function withPairs(vowelPairs: RootVowelPairs): LanguageConfig {
  return {
    ...englishConfig,
    targets: {
      ...englishConfig.targets,
      phonemeLengthWeights: [[7, 1]],
      phonemeToSyllableWeights: { 7: [[3, 1]] },
    },
    root: {
      ...englishConfig.root,
      generationWeights: {
        ...englishConfig.root.generationWeights,
        onsetLength: { ...englishConfig.root.generationWeights.onsetLength, rootInitial: { 3: { 7: { 1: [[1, 1]] } } } },
        codaLength: {
          ...englishConfig.root.generationWeights.codaLength,
          rootFinal: { counts: { n: 1 }, lengths: { 3: { 7: [[1, 1]] } } },
        },
      },
      hiatusPolicy: { ...englishConfig.root.hiatusPolicy!, planGuardProbability: 0, vowelPairs },
    },
  };
}

const bridged = (trace: WordTrace) => trace.structural.flatMap(event =>
  event.event === "vowelHiatusFallback" ? [event.rightSyllableIndex] : []);

describe("planned vowel pairs in roots (#685)", () => {
  describe("the draw", () => {
    // Seven phones less three vowels and the two edge consonants leave two in the middle.
    const table: RootVowelPairs = { 3: { 2: { "": 3, "1": 1 }, 1: { "2": 5 } } };

    it("reads the row for the root's syllables and medial consonants", () => {
      const drawn = Array.from({ length: 8 }, (_, i) =>
        sampleVowelPairs({ ...limits, vowelPairs: table }, 7, 3, edges, () => (i + 0.5) / 8));
      expect(drawn.filter(pairs => pairs.length === 0)).toHaveLength(6);
      expect(drawn.filter(pairs => pairs[0] === 1)).toHaveLength(2);
    });

    it("skips the random draw when there is no choice", () => {
      const rand = vi.fn(() => 0);
      expect(sampleVowelPairs({ ...limits, vowelPairs: table }, 6, 3, edges, rand)).toEqual([2]);
      expect(sampleVowelPairs({ ...limits, vowelPairs: table }, 9, 3, edges, rand)).toEqual([]);
      expect(sampleVowelPairs(limits, 7, 3, edges, rand)).toEqual([]);
      expect(sampleVowelPairs({ ...limits, vowelPairs: table }, 7, 3, { ...edges, finalCodaLength: undefined }, rand)).toEqual([]);
      expect(rand).not.toHaveBeenCalled();
    });

    it("drops a pair that would leave more consonants than the other boundaries hold", () => {
      const narrow = { maxOnsetLength: 1, maxCodaLength: 0, vowelPairs: table };
      expect(sampleVowelPairs(narrow, 7, 3, edges, () => 0)).toEqual([]);
    });
  });

  it("keeps a planned pair open and still bridges every other gap", () => {
    const generator = createGenerator(withPairs({ 3: { 2: { "1": 1 } } }));
    const free = createGenerator(withPairs({ 3: { 2: { "": 1 } } }));
    let bridges = 0;
    for (let seed = 0; seed < 200; seed++) {
      const word = generator.generateWord({ seed, morphology: false, trace: true });
      const [first, second] = word.trace!.syllablePlans!;
      expect([first.codaLength, second.onsetLength], `seed ${seed}`).toEqual([0, 0]);
      expect(bridged(word.trace!), `seed ${seed}`).not.toContain(1);
      const root = word.lexical!.root;
      expect([root[0].coda, root[1].onset], `seed ${seed}`).toEqual([[], []]);
      bridges += bridged(free.generateWord({ seed, morphology: false, trace: true }).trace!).length;
    }
    expect(bridges).toBeGreaterThan(0);
  });

  it("weighs the second vowel by the first, smoothed toward the pooled shares", () => {
    const factors = buildSecondVowelFactors({ a: { x: 30, y: 10 }, b: { y: 40 } });
    const [x, y] = [30 / 80, 50 / 80];
    expect(factors.get("a")!.get("x")).toBeCloseTo((30 + PRIOR_VOWEL_PAIRS * x) / (40 + PRIOR_VOWEL_PAIRS) / x, 12);
    // b never leads to x, so only the prior keeps it possible.
    expect(factors.get("b")!.get("x")).toBeCloseTo(PRIOR_VOWEL_PAIRS / (40 + PRIOR_VOWEL_PAIRS), 12);
    expect(factors.get("b")!.get("y")).toBeCloseTo((40 + PRIOR_VOWEL_PAIRS * y) / (40 + PRIOR_VOWEL_PAIRS) / y, 12);
    expect(factors.get("c")).toBeUndefined();
  });

  describe("stress before a vowel", () => {
    const nuclei = { "ə": { open: [1, 0, 3], closed: [2, 0, 2] }, "aɪ": { open: [3, 0, 1], closed: [1, 0, 1] } } as const;
    const table: FittedStressTable = {
      ...englishConfig.phonology.stress.fitted!,
      patterns: { 2: { PU: 3, UP: 1 } },
      nuclei: { initial: nuclei, medial: nuclei, final: nuclei },
      finalSingleOnsets: undefined, finalSchwaCodas: undefined,
    };

    it("uses the open counts where a table has none before a vowel", () => {
      const model = prepareFittedStress(table);
      expect(model.factors.initial.beforeVowel).toBe(model.factors.initial.open);
      expect(model.closureShares.initial.beforeVowel).toBe(model.closureShares.initial.open);
    });

    it("uses its own counts where a table has them", () => {
      const model = prepareFittedStress({
        ...table,
        nuclei: { ...table.nuclei, initial: { ...nuclei, "aɪ": { ...nuclei["aɪ"], beforeVowel: [9, 0, 0] } } },
      });
      const [primary, , unstressed] = model.closureShares.initial.beforeVowel;
      expect(primary).toBeGreaterThan(unstressed);
      expect(model.factors.initial.beforeVowel.get("aɪ")![0]).toBeGreaterThan(1);
      expect(model.factors.medial.beforeVowel).toBe(model.factors.medial.open);
    });
  });
});
