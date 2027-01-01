import { describe, it, expect } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { TraceCollector, traceStage, type StructuralTrace } from "./trace.js";
import type { Phoneme, Syllable, Word } from "../types.js";
import { findExample } from "../test-support/find-example.js";

const byEvent =
  <E extends StructuralTrace["event"]>(event: E) =>
    (entry: StructuralTrace): entry is Extract<StructuralTrace, { event: E }> =>
      entry.event === event;

describe("trace pipeline", () => {
  it("attaches a trace when trace: true is passed", () => {
    const t = generateWord({ seed: 42, trace: true, morphology: false }).trace!;
    expect(t.stages[0].name).toBe("engineDraws");
    expect(t.stages.some((stage) => stage.name === "generateSyllables")).toBe(true);

    const weightedSelections = t.graphemeSelections.filter((g) => g.weights.length > 1);
    expect(weightedSelections.length).toBeGreaterThan(0);
    expect(weightedSelections.some((g) => g.roll > 0)).toBe(true);
    expect(t.summary.totalDecisions).toBe(t.graphemeSelections.length);

    expect(t.syllablePlans).toHaveLength(t.syllableCount);
    expect(t.syllablePlans!.reduce((total, plan) => total + 1 + plan.onsetLength + plan.codaLength, 0))
      .toBe(t.targetPhonemeCount);
  });

  it("does not attach a trace when trace option is not set", () => {
    const word = generateWord({ seed: 42, morphology: false });
    expect(word.trace).toBeUndefined();
  });

  it("counts repairs, and records only those that changed a sound", () => {
    const { word } = findExample((candidate) => candidate.trace!.repairs.length > 0, {
      property: "a repaired root", limit: 200, options: { morphology: false },
    });
    expect(word.trace!.summary.repairCount).toBe(word.trace!.repairs.length);
    for (const { before, after } of word.trace!.repairs) expect(before).not.toBe(after);
  });

  it.each([["prefixed", "prefix"], ["suffixed", "suffix"]] as const)("names the affix of a %s word", (template, part) => {
    const { word } = findExample(({ trace }) => trace!.morphology?.template === template, {
      property: `a ${template} word`, limit: 200,
    });
    expect(word.trace!.morphology![part]).toEqual(expect.any(String));
  });

  it("does not include morphology trace when morphology is not used", () => {
    const word = generateWord({ seed: 42, trace: true, morphology: false });
    expect(word.trace!.morphology).toBeUndefined();
  });

  it("captures boundary adjustment drops with their affected syllables", () => {
    const generator = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        sonorityHierarchy: {
          ...englishConfig.phonology.sonorityHierarchy,
          placeOfArticulation: {},
          voicedBonus: 0,
          tenseBonus: 0,
        },
      },
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          boundaryPolicy: {
            ...englishConfig.root.generationWeights.boundaryPolicy,
            equalSonorityDrop: 100,
          },
        },
      },
    });
    let found = false;
    for (let seed = 0; seed < 500; seed++) {
      const word = generator.generateWord({
        seed,
        syllableCount: 4,
        trace: true,
        morphology: false,
      });
      const drop = word.trace!.structural.find(byEvent("boundaryDrop"));
      if (!drop) continue;
      expect(drop.probability).toBe(100);
      expect(drop.dropped.length).toBeGreaterThan(0);
      expect(drop.beforeOnset.length).toBeGreaterThan(0);
      expect(drop.rightSyllableIndex).toBe(drop.leftSyllableIndex + 1);
      expect(drop.leftSyllableIndex).toBeGreaterThanOrEqual(0);
      expect(drop.rightSyllableIndex).toBeLessThan(4);
      expect(Number.isFinite(drop.equalSonority)).toBe(true);
      found = true;
      break;
    }
    expect(found).toBe(true);
  });

  it("captures structured SSP and rising-coda boundary payloads", () => {
    const generator = createGenerator({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          boundaryPolicy: {
            ...englishConfig.root.generationWeights.boundaryPolicy,
            equalSonorityDrop: 100,
            risingCodaDrop: 100,
          },
        },
      },
    });

    let sawSsp = false;
    let sawRising = false;
    for (let s = 0; s < 4000; s++) {
      const w = generator.generateWord({
        seed: s,
        trace: true,
        morphology: false,
        syllableCount: 4,
      });
      for (const event of w.trace!.structural) {
        if (event.event === "sspBoundaryDrop") {
          expect(["rule1", "rule2", "rule3", "multi"]).toContain(
            event.violation,
          );
          sawSsp = true;
        }
        if (event.event === "risingCodaBoundaryDrop") {
          sawRising = true;
        }
      }
      if (sawSsp && sawRising) break;
    }

    expect(sawSsp).toBe(true);
    expect(sawRising).toBe(true);
  });

  it("leaves two root vowels in a row only where the shape plan put them", () => {
    let pairs = 0;
    for (let seed = 0; seed < 2000; seed++) {
      const { trace } = generateWord({ seed, trace: true, morphology: true });
      const plans = trace!.syllablePlans!;
      const root = trace!.stages.find(stage => stage.name === "generateSyllables")!.after;
      for (let i = 1; i < root.length; i++) {
        if (root[i - 1].coda.length > 0 || root[i].onset.length > 0) continue;
        pairs++;
        expect([plans[i - 1].codaLength, plans[i].onsetLength], `seed ${seed}, syllable ${i}`).toEqual([0, 0]);
      }
    }
    expect(pairs).toBeGreaterThan(0);
  });
});

describe("trace stages", () => {
  const syllable = (...sounds: string[]): Syllable => ({
    onset: [],
    nucleus: sounds.map((sound) => ({ sound } as Phoneme)),
    coda: [],
  });

  it("runs the stage and returns its result without a collector", () => {
    const word = { syllables: [syllable("a")] };
    expect(traceStage(undefined, "noop", word, () => 7)).toBe(7);
  });

  it("snapshots the syllables before the stage and re-reads them after", () => {
    const trace = new TraceCollector();
    const word = { syllables: [syllable("a")] };
    const result = traceStage(trace, "replace", word, () => {
      word.syllables = [syllable("e"), syllable("i")];
      return "done";
    });
    expect(result).toBe("done");
    expect(trace.stages).toEqual([
      {
        name: "replace",
        before: [{ onset: [], nucleus: ["a"], coda: [], stress: undefined }],
        after: [
          { onset: [], nucleus: ["e"], coda: [], stress: undefined },
          { onset: [], nucleus: ["i"], coda: [], stress: undefined },
        ],
      },
    ]);
  });

  it("records no stage when the stage throws", () => {
    const trace = new TraceCollector();
    expect(() =>
      trace.stage("fail", { syllables: [] }, () => {
        throw new Error("boom");
      }),
    ).toThrow("boom");
    expect(trace.stages).toEqual([]);
  });

  it("records the pipeline stages in order", () => {
    const rootStages = [
      "engineDraws",
      "generateSyllables",
      "repairClusters",
      "repairFinalCoda",
      "repairClusterShape",
      "repairHAfterBackVowel",
      "applyStress",
      "repairStressedNuclei",
      "repairNucleusWordPositions",
    ];
    const alternation = ["alternateUnstressedRootNuclei"];
    const affixStages = ["assembleMorphology", "repairFinalStressedNuclei"];
    const surfaceStages = ["generateWrittenForm", "generatePronunciation"];
    const rootSyllables = (word: Word) =>
      word.trace!.stages.find((stage) => stage.name === "generateSyllables")!.after.length;
    const cases = [
      { affixed: false, polysyllabic: true, expected: [...rootStages, ...alternation, ...surfaceStages] },
      { affixed: false, polysyllabic: false, expected: [...rootStages, ...surfaceStages] },
      { affixed: true, polysyllabic: true, expected: [...rootStages, ...alternation, ...affixStages, ...surfaceStages] },
      { affixed: true, polysyllabic: false, expected: [...rootStages, ...affixStages, ...surfaceStages] },
    ];
    for (const { affixed, polysyllabic, expected } of cases) {
      const { word } = findExample(
        (candidate) => candidate.trace!.summary.morphologyApplied === affixed
          && rootSyllables(candidate) > 1 === polysyllabic,
        {
          property: `an ${affixed ? "affixed" : "unaffixed"} ${polysyllabic ? "polysyllabic" : "monosyllabic"} root`,
          limit: 50,
          options: affixed ? {} : { morphology: false },
        },
      );
      expect(word.trace!.stages.map((stage) => stage.name)).toEqual(expected);
    }
  });
});
