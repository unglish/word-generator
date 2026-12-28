import { describe, it, expect } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index";
import type { Affix } from "../config/language";
import type { WordTrace } from "./trace";

const WORD_STAGES = new Set([
  "assembleMorphology",
  "repairFinalStressedNuclei",
  "generatePronunciation",
]);
const rootStages = (trace: WordTrace) =>
  trace.stages.filter((stage) => !WORD_STAGES.has(stage.name));

describe("Word Generator", () => {
  it("treats requested counts as root counts across the default morphology mix", () => {
    let shortAffixed = 0;
    let longAffixed = 0;
    for (let syllableCount = 1; syllableCount <= 7; syllableCount++) {
      for (let seed = 0; seed < 20; seed++) {
        const word = generateWord({ seed, syllableCount, trace: true });
        const trace = word.trace!;
        expect(trace.syllableCount).toBe(syllableCount);
        expect(trace.syllablePlans).toHaveLength(syllableCount);
        expect(word.lexical!.root).toHaveLength(syllableCount);
        for (const stage of rootStages(trace)) {
          expect(stage.after).toHaveLength(syllableCount);
        }
        const realized = trace.morphology?.realization;
        const added =
          (realized?.prefix?.resolved.syllableCount ?? 0) +
          (realized?.suffix?.resolved.syllableCount ?? 0);
        expect(word.syllables).toHaveLength(syllableCount + added);
        if (trace.summary.morphologyApplied && syllableCount === 1) shortAffixed++;
        if (trace.summary.morphologyApplied && syllableCount === 7) longAffixed++;
      }
    }
    expect(shortAffixed).toBeGreaterThan(longAffixed);
  });

  it("selects the same root regardless of affix phone, syllable, and letter costs", () => {
    const short: Affix = {
      type: "suffix",
      written: "s",
      phonemes: ["z"],
      syllables: [],
      syllableCount: 0,
      stressEffect: "none",
      frequency: 1,
    };
    const long: Affix = {
      ...short,
      written: "nanananananana",
      phonemes: ["ɑ", "n", "ɑ", "n", "ɑ", "n"],
      syllables: Array.from({ length: 3 }, () => ({
        onset: [],
        nucleus: ["ɑ"],
        coda: ["n"],
      })),
      syllableCount: 3,
    };
    const make = (suffix: Affix) =>
      createGenerator({
        ...englishConfig,
        morphology: {
          ...englishConfig.morphology!,
          prefixes: [],
          suffixes: [suffix],
          templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
        },
      });
    const shortGenerator = make(short);
    const longGenerator = make(long);
    for (let seed = 0; seed < 64; seed++) {
      const a = shortGenerator.generateWord({ seed, trace: true });
      const b = longGenerator.generateWord({ seed, trace: true });
      expect(rootStages(b.trace!)).toEqual(rootStages(a.trace!));
      expect(b.lexical!.root).toEqual(a.lexical!.root);
      expect(b.trace!.graphemeSelections).toEqual(a.trace!.graphemeSelections);
      expect(b.trace!.targetPhonemeCount).toBe(a.trace!.targetPhonemeCount);
      expect(b.trace!.syllablePlans).toEqual(a.trace!.syllablePlans);
      expect(b.trace!.attempts).toBe(a.trace!.attempts);
      expect(b.syllables).toHaveLength(a.syllables.length + 3);
    }
    const seven = longGenerator.generateWord({ seed: 13, syllableCount: 7, trace: true });
    expect(seven.trace!.syllableCount).toBe(7);
    expect(seven.syllables).toHaveLength(10);
    expect(() => longGenerator.generateWord({ syllableCount: 8 })).toThrow(RangeError);
  });

  it("risingCodaDrop policy gates rising-coda drop events", () => {
    const alwaysDrop = createGenerator({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          boundaryPolicy: { ...englishConfig.root.generationWeights.boundaryPolicy, risingCodaDrop: 100 },
        },
      },
    });
    const neverDrop = createGenerator({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          boundaryPolicy: { ...englishConfig.root.generationWeights.boundaryPolicy, risingCodaDrop: 0 },
        },
      },
    });
    const dropped = (generator: typeof alwaysDrop, seed: number) =>
      generator.generateWord({ seed, morphology: false, trace: true, syllableCount: 4 })
        .trace!.structural.some((e) => e.event === "risingCodaBoundaryDrop");
    const seeds: number[] = [];
    for (let seed = 0; seed < 4000 && seeds.length < 3; seed++) {
      if (dropped(alwaysDrop, seed)) seeds.push(seed);
    }
    expect(seeds).not.toEqual([]);
    expect(seeds.filter((seed) => dropped(neverDrop, seed))).toEqual([]);
  });

  it("terminates with fractional cluster limits and onset length keys", () => {
    const fractionalLimit = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        clusterLimits: { ...englishConfig.phonology.clusterLimits!, maxOnset: 1.5 },
      },
    });
    const fractionalWeightKey = createGenerator({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          onsetLength: {
            ...englishConfig.root.generationWeights.onsetLength,
            followingNucleus: [[0, 0], [0.5, 675], [2, 125], [3, 80]],
          },
        },
      },
    });
    for (let seed = 1; seed <= 60; seed++) {
      expect(fractionalLimit.generateWord({ seed, morphology: seed % 3 !== 0 }).written.clean.length).toBeGreaterThan(0);
      expect(fractionalWeightKey.generateWord({ seed, morphology: seed % 3 !== 0 }).written.clean.length).toBeGreaterThan(0);
    }
  });

  it("preserves affixed hyphenation without writtenFormConstraints and caps consonants when maxConsonantLetters is set", () => {
    const unconstrained = createGenerator({ ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints: undefined } });
    const capped = createGenerator({ ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints: { maxConsonantLetters: 2 } } });

    expect(unconstrained.generateWord({ seed: 4, morphology: true }).written).toEqual({
      clean: "coded",
      hyphenated: "cod-ed",
    });
    expect(unconstrained.generateWord({ seed: 2, morphology: true }).written).toEqual({
      clean: "chints",
      hyphenated: "chint-s",
    });
    expect(capped.generateWord({ seed: 2, morphology: true }).written).toEqual({
      clean: "chins",
      hyphenated: "chins",
    });
  });
});
