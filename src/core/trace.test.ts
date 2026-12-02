import { describe, it, expect } from "vitest";
import { createGenerator, generateWord } from "./generate.js";
import { englishConfig } from "../config/english.js";
import { ENGLISH_VOWEL_SOUND_SET } from "./vowel-sounds.js";
import { TraceCollector, traceStage, type StructuralTrace } from "./trace.js";
import type { Phoneme, Syllable, Word } from "../types.js";
import { findExample } from "../test-support/find-example.js";

const byEvent =
  <E extends StructuralTrace["event"]>(event: E) =>
    (entry: StructuralTrace): entry is Extract<StructuralTrace, { event: E }> =>
      entry.event === event;

describe("trace pipeline", () => {
  it("attaches a trace when trace: true is passed", () => {
    const word = generateWord({ seed: 42, trace: true, morphology: false });
    expect(word.trace).toBeDefined();
    const t = word.trace!;

    // stages
    expect(t.stages.length).toBeGreaterThan(0);
    expect(t.stages[0].name).toBe("engineDraws");
    expect(t.stages.some((stage) => stage.name === "generateSyllables")).toBe(true);
    for (const stage of t.stages) {
      expect(stage).toHaveProperty("name");
      expect(stage).toHaveProperty("before");
      expect(stage).toHaveProperty("after");
      expect(Array.isArray(stage.before)).toBe(true);
      expect(Array.isArray(stage.after)).toBe(true);
    }

    // grapheme selections
    expect(t.graphemeSelections.length).toBeGreaterThan(0);
    for (const g of t.graphemeSelections) {
      expect(typeof g.index).toBe("number");
      expect(typeof g.phoneme).toBe("string");
      expect(typeof g.position).toBe("string");
      expect(typeof g.syllableIndex).toBe("number");
      expect(Array.isArray(g.candidates)).toBe(true);
      expect(Array.isArray(g.afterCondition)).toBe(true);
      expect(Array.isArray(g.afterPosition)).toBe(true);
      expect(Array.isArray(g.weights)).toBe(true);
      expect(typeof g.roll).toBe("number");
      expect(typeof g.selected).toBe("string");
      expect(typeof g.emitted).toBe("string");
      expect(typeof g.doubled).toBe("boolean");
    }
    const weightedSelections = t.graphemeSelections.filter(
      (g) => g.weights.length > 1,
    );
    expect(weightedSelections.length).toBeGreaterThan(0);
    expect(weightedSelections.some((g) => g.roll > 0)).toBe(true);

    // summary
    expect(t.summary).toBeDefined();
    expect(typeof t.summary.totalDecisions).toBe("number");
    expect(typeof t.summary.repairCount).toBe("number");
    expect(typeof t.summary.morphologyApplied).toBe("boolean");
    expect(t.summary.totalDecisions).toBe(t.graphemeSelections.length);
    expect(typeof t.targetPhonemeCount).toBe("number");
    expect(Array.isArray(t.syllablePlans)).toBe(true);
    expect(t.syllablePlans).toHaveLength(t.syllableCount);
    expect(
      t.syllablePlans!.reduce(
        (total, plan) => total + 1 + plan.onsetLength + plan.codaLength,
        0,
      ),
    ).toBe(t.targetPhonemeCount);
  });

  it("does not attach a trace when trace option is not set", () => {
    const word = generateWord({ seed: 42, morphology: false });
    expect(word.trace).toBeUndefined();
  });

  it("stage snapshots use string arrays, not Phoneme objects", () => {
    const word = generateWord({
      seed: 42,
      trace: true,
      syllableCount: 2,
      morphology: false,
    });
    const afterGen = word.trace!.stages.find(
      (s) => s.name === "generateSyllables",
    )!;
    expect(afterGen.after.length).toBeGreaterThan(0);
    for (const snap of afterGen.after) {
      for (const sound of [...snap.onset, ...snap.nucleus, ...snap.coda]) {
        expect(typeof sound).toBe("string");
      }
    }
  });

  it("keeps top-down plan data deterministic for a fixed seed", () => {
    const first = generateWord({
      seed: 85,
      trace: true,
      morphology: true,
      mode: "lexicon",
    });
    const second = generateWord({
      seed: 85,
      trace: true,
      morphology: true,
      mode: "lexicon",
    });

    expect(first.trace?.targetPhonemeCount).toBe(
      second.trace?.targetPhonemeCount,
    );
    expect(first.trace?.syllablePlans).toEqual(second.trace?.syllablePlans);
  });

  it("captures repair traces with rule, before, and after", () => {
    let foundRepair = false;
    for (let s = 0; s < 200; s++) {
      const w = generateWord({ seed: s, trace: true, morphology: false });
      if (w.trace!.repairs.length > 0) {
        const r = w.trace!.repairs[0];
        expect(typeof r.rule).toBe("string");
        expect(typeof r.before).toBe("string");
        expect(typeof r.after).toBe("string");
        expect(r.before).not.toBe(r.after);
        foundRepair = true;
        break;
      }
    }
    expect(foundRepair).toBe(true);
  });

  it("summary.repairCount matches repairs array length", () => {
    const word = generateWord({ seed: 10, trace: true, morphology: false });
    const t = word.trace!;
    expect(t.summary.repairCount).toBe(t.repairs.length);
  });

  it("captures orthography ownership aligned to final written form", () => {
    const word = generateWord({ seed: 42, trace: true, morphology: false });
    const t = word.trace!;
    expect(t.orthography).toBeDefined();

    const o = t.orthography!;
    expect(o.surface).toBe(word.written.clean);
    expect(o.chars.length).toBe(word.written.clean.length);
    expect(o.graphemeUnits.length).toBe(t.graphemeSelections.length);
    if (o.phonemeUnits) {
      expect(o.phonemeUnits.length).toBe(t.graphemeSelections.length);
    }

    for (let i = 0; i < o.chars.length; i++) {
      expect(o.chars[i].index).toBe(i);
      expect(typeof o.chars[i].char).toBe("string");
    }

    const presentUnits = o.graphemeUnits.filter((u) => u.present);
    expect(presentUnits.length).toBeGreaterThan(0);
    for (const unit of presentUnits) {
      expect(unit.start).not.toBeNull();
      expect(unit.end).not.toBeNull();
      expect(unit.start!).toBeGreaterThanOrEqual(0);
      expect(unit.end!).toBeGreaterThanOrEqual(unit.start!);
      expect(unit.end!).toBeLessThan(word.written.clean.length);
    }
  });

  it("traces morphology plan details when morphology is enabled", () => {
    let found = false;
    for (let s = 0; s < 200; s++) {
      const w = generateWord({ seed: s, morphology: true, trace: true });
      if (w.trace!.morphology && w.trace!.morphology.template !== "bare") {
        const m = w.trace!.morphology;
        expect(typeof m.template).toBe("string");
        expect(typeof m.syllableReduction).toBe("number");
        // At least one of prefix/suffix should be defined for non-bare
        expect(m.prefix !== undefined || m.suffix !== undefined).toBe(true);
        found = true;
        break;
      }
    }
    expect(found).toBe(true);
  });

  it("does not include morphology trace when morphology is not used", () => {
    const word = generateWord({ seed: 42, trace: true, morphology: false });
    expect(word.trace!.morphology).toBeUndefined();
  });

  it("captures boundary adjustment drops with their affected syllables", () => {
    const generator = createGenerator({
      ...englishConfig,
      sonorityHierarchy: {
        ...englishConfig.sonorityHierarchy,
        placeOfArticulation: {},
        voicedBonus: 0,
        tenseBonus: 0,
      },
      generationWeights: {
        ...englishConfig.generationWeights,
        boundaryPolicy: {
          ...englishConfig.generationWeights.boundaryPolicy,
          equalSonorityDrop: 100,
        },
      },
    });
    let found = false;
    for (let seed = 0; seed < 500; seed++) {
      const word = generator.generateWord({
        seed,
        syllableCount: 4,
        mode: "text",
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
      generationWeights: {
        ...englishConfig.generationWeights,
        boundaryPolicy: {
          ...englishConfig.generationWeights.boundaryPolicy,
          equalSonorityDrop: 100,
          risingCodaDrop: 100,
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
        mode: "text",
        syllableCount: 4,
      });
      for (const event of w.trace!.structural) {
        if (event.event === "sspBoundaryDrop") {
          expect(typeof event.dropped).toBe("string");
          expect(Array.isArray(event.preDropCoda)).toBe(true);
          expect(Array.isArray(event.remainingCoda)).toBe(true);
          expect(Array.isArray(event.onset)).toBe(true);
          expect(["rule1", "rule2", "rule3", "multi"]).toContain(
            event.violation,
          );
          sawSsp = true;
        }
        if (event.event === "risingCodaBoundaryDrop") {
          expect(typeof event.dropped).toBe("string");
          expect(Array.isArray(event.preDropCoda)).toBe(true);
          expect(Array.isArray(event.remainingCoda)).toBe(true);
          expect(Array.isArray(event.onset)).toBe(true);
          expect(typeof event.probability).toBe("number");
          sawRising = true;
        }
      }
      if (sawSsp && sawRising) break;
    }

    expect(sawSsp).toBe(true);
    expect(sawRising).toBe(true);
  });

  it("traces final-s extension in the legacy engine", () => {
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    let found = false;
    for (let s = 0; s < 500; s++) {
      const w = generateWord({ seed: s, trace: true, morphology: false, mode: "text" });
      const finalS = w.trace!.structural.filter(byEvent("finalS"));
      if (finalS.length > 0) {
        expect(finalS[0].probability).toBeGreaterThanOrEqual(0);
        if (finalS[0].clusterWeightApplied) {
          expect(typeof finalS[0].clusterWeight).toBe("number");
        }
        found = true;
        break;
      }
    }
    expect(found).toBe(true);
  });

  it("traces nasal+stop extension in the legacy engine", () => {
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    let found = false;
    for (let s = 0; s < 2000; s++) {
      const w = generateWord({ seed: s, trace: true, morphology: false, mode: "text" });
      const ext = w.trace!.structural.filter(byEvent("nasalStopExtension"));
      if (ext.length > 0) {
        expect(typeof ext[0].nasal).toBe("string");
        expect(typeof ext[0].appendedStop).toBe("string");
        expect(typeof ext[0].probability).toBe("number");
        found = true;
        break;
      }
    }
    expect(found).toBe(true);
  });

  it("vowel-hiatus fallback trace entries use typed payload", () => {
    for (let s = 0; s < 2000; s++) {
      const w = generateWord({ seed: s, trace: true });
      const events = w.trace!.structural.filter(byEvent("vowelHiatusFallback"));
      for (const event of events) {
        expect(event.inserted).toBe("h");
        expect(event.rightSyllableIndex).toBe(event.leftSyllableIndex + 1);
      }
    }
  });

  it("aspirationDecision trace entries use typed payload", () => {
    const w = generateWord({ seed: 42, trace: true, morphology: false });
    const events = w.trace!.structural.filter(byEvent("aspirationDecision"));
    expect(events.length).toBeGreaterThan(0);
    const payload = events[0];
    expect(typeof payload.evaluated).toBe("boolean");
    expect(typeof payload.syllableIndex).toBe("number");
    expect(typeof payload.eligible).toBe("boolean");
    expect(typeof payload.applied).toBe("boolean");
    if (payload.evaluated) {
      expect(typeof payload.ruleId).toBe("string");
      expect(typeof payload.probability).toBe("number");
      expect(typeof payload.roll).toBe("number");
      expect(typeof payload.targetSegment).toBe("string");
      expect(typeof payload.targetIndex).toBe("number");
      expect(typeof payload.targetPhoneme).toBe("string");
    } else {
      expect(payload.ruleId).toBeNull();
      expect(payload.probability).toBeNull();
      expect(payload.roll).toBeNull();
      expect(
        payload.targetSegment === null ||
          typeof payload.targetSegment === "string",
      ).toBe(true);
      expect(
        payload.targetIndex === null || typeof payload.targetIndex === "number",
      ).toBe(true);
    }
  });

  it("records target segment/index for non-onset aspiration rules", () => {
    const generator = createGenerator({
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        aspiration: {
          enabled: true,
          targets: [{ segment: "nucleus", index: 0 }],
          rules: [
            { id: "always", when: { wordInitial: true }, probability: 100 },
          ],
          fallbackProbability: 100,
        },
      },
    });

    const w = generator.generateWord({
      seed: 42,
      trace: true,
      morphology: false,
    });
    const events = w.trace!.structural.filter(byEvent("aspirationDecision"));
    expect(events.length).toBeGreaterThan(0);
    const payload = events[0];
    expect(payload.targetSegment).toBe("nucleus");
    expect(payload.targetIndex).toBe(0);
    expect(typeof payload.targetPhoneme).toBe("string");
  });

  it.each(["legacy-weighted", "joint-rime-onset"])("%s post-vowel glide policy controls root glide transitions", (rootEngine) => {
    const zeroGlideGenerator = createGenerator({
      ...englishConfig,
      rootEngine,
      hiatusPolicy: {
        ...englishConfig.hiatusPolicy!,
        postVowelGlideMultiplier: 0,
      },
    });
    const baselineGenerator = createGenerator({
      ...englishConfig,
      rootEngine,
      hiatusPolicy: {
        ...englishConfig.hiatusPolicy!,
        postVowelGlideMultiplier: 0.08,
      },
    });

    const countGlideTransitions = (
      generate: (seed: number) => ReturnType<typeof generateWord>,
    ): number => {
      let transitions = 0;
      for (let s = 0; s < 2000; s++) {
        const w = generate(s);
        const stage = w.trace!.stages.find(
          (st) => st.name === "generateSyllables",
        );
        if (!stage) continue;
        const seq = stage.after.flatMap((syl) => [
          ...syl.onset,
          ...syl.nucleus,
          ...syl.coda,
        ]);
        for (let i = 0; i < seq.length - 1; i++) {
          if (!ENGLISH_VOWEL_SOUND_SET.has(seq[i])) continue;
          if (seq[i + 1] === "w" || seq[i + 1] === "j") {
            transitions++;
          }
        }
      }
      return transitions;
    };

    const zeroTransitions = countGlideTransitions((seed) =>
      zeroGlideGenerator.generateWord({
        seed,
        trace: true,
        morphology: false,
        mode: "lexicon",
      }),
    );
    const baselineTransitions = countGlideTransitions((seed) =>
      baselineGenerator.generateWord({
        seed,
        trace: true,
        morphology: false,
        mode: "lexicon",
      }),
    );

    expect(zeroTransitions).toBe(0);
    expect(baselineTransitions).toBeGreaterThan(0);
  });

  it("root hiatus fallback honors configured bridge phoneme", () => {
    const bridgeGenerator = createGenerator({
      ...englishConfig,
      hiatusPolicy: {
        ...englishConfig.hiatusPolicy!,
        planGuardProbability: 0,
        postVowelGlideMultiplier: 0,
        fallbackBridgeOnsets: [["j", 100]],
      },
    });

    let found = false;
    for (let s = 0; s < 6000; s++) {
      const w = bridgeGenerator.generateWord({
        seed: s,
        trace: true,
        morphology: false,
        mode: "lexicon",
        syllableCount: 3,
      });
      const events = w.trace!.structural.filter(byEvent("vowelHiatusFallback"));
      if (events.length > 0) {
        for (const event of events) {
          expect(event.inserted).toBe("j");
        }
        found = true;
        break;
      }
    }
    expect(found).toBe(true);
  });

  it("keeps root-stage hiatus low in traced samples", () => {
    let hiatus = 0;
    let boundaries = 0;
    for (let s = 0; s < 2000; s++) {
      const w = generateWord({
        seed: s,
        trace: true,
        morphology: true,
        mode: "lexicon",
      });
      const stage = w.trace!.stages.find(
        (st) => st.name === "generateSyllables",
      );
      expect(stage).toBeDefined();
      const syls = stage!.after;
      for (let i = 1; i < syls.length; i++) {
        boundaries++;
        if (syls[i - 1].coda.length === 0 && syls[i].onset.length === 0)
          hiatus++;
      }
    }
    expect(boundaries).toBeGreaterThan(0);
    const rate = hiatus / boundaries;
    expect(rate).toBeLessThan(0.02);
  });

  it("structural array is always present (may be empty)", () => {
    const word = generateWord({ seed: 42, trace: true, morphology: false });
    expect(Array.isArray(word.trace!.structural)).toBe(true);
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
    // Default lexicon mode alternates unstressed nuclei only in a polysyllabic root.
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
