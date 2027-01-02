import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, generateWords, type Word } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import { readSounds } from "../test-support/sounds.js";
import { traceStage, type StageSnapshot, type WordTrace } from "./trace.js";

const traced = (word: Word): WordTrace => {
  if (!word.trace) throw new Error(`${word.written.clean} has no trace.`);
  return word.trace;
};
const emptyTrace = (): WordTrace => ({ syllableCount: 0, targetPhonemeCount: 0, syllablePlans: [], structural: [], stages: [], graphemeSelections: [], repairs: [] });

describe("the trace of a word", () => {
  it("is there only when asked for", () => {
    expect(generateWord({ seed: 42 })).not.toHaveProperty("trace");
    expect(generateWord({ seed: 42, trace: true }).trace).toMatchObject({ engine: "joint-rime-onset", writer: "fitted-pair-trigram" });
  });

  it("names its affixes, and none with morphology off", () => {
    const shapes = new Map(generateWords(300, { seed: 1, trace: true }).map(traced)
      .map(({ morphology }) => [morphology?.template, [typeof morphology?.prefix, typeof morphology?.suffix]]));
    expect(Object.fromEntries(shapes)).toEqual({
      bare: ["undefined", "undefined"], prefixed: ["string", "undefined"], suffixed: ["undefined", "string"], both: ["string", "string"],
    });
    expect(traced(generateWord({ seed: 42, trace: true, morphology: false })).morphology).toBeUndefined();
  });

  it("has the plan, the letters and the sounds that the word was made of", () => {
    const isReread = (word: Word) => traced(word).repairs.some(({ rule }) => rule === "readStressedOpening");
    for (const word of generateWords(300, { seed: 1, trace: true }).filter((each) => !isReread(each))) {
      const { targetPhonemeCount, syllablePlans, graphemeSelections, morphology, repairs } = traced(word);
      expect(syllablePlans.reduce((total, { onsetLength, codaLength }) => total + 1 + onsetLength + codaLength, 0)).toBe(targetPhonemeCount);
      expect(graphemeSelections.map(({ phoneme }) => phoneme))
        .toEqual(word.lexical?.root.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]).map(({ sound }) => sound));
      for (const { weights, emitted } of graphemeSelections) expect(["", ...weights.map(([letters]) => letters)]).toContain(emitted);
      const spelled = morphology?.parts?.map(({ text }) => text) ?? graphemeSelections.map(({ emitted }) => emitted);
      expect(spelled.join("")).toBe(word.written.clean);
      for (const { before, after } of repairs) expect(before).not.toBe(after);
    }
  });

  it.each([["bare", []], ["both", ["assembleMorphology", "repairFinalStressedNuclei"]]])("lists the stages of a %s word in order, each from where the last one ended", (template, affixStages) => {
    const { word } = findExample(({ trace }) => trace?.morphology?.template === template, { property: `a ${template} word`, limit: 200 });
    const { stages } = traced(word);
    expect(stages.map(({ name }) => name)).toEqual([
      "engineDraws", "generateSyllables", "repairClusters", "applyStress", "repairStressedNuclei", "repairNucleusWordPositions",
      "alternateUnstressedRootNuclei", "alternateMedialOnset", ...affixStages, "generatePronunciation",
    ]);
    const root = stages.slice(0, 8);
    expect(root.slice(1).map(({ before }) => before)).toEqual(root.slice(0, -1).map(({ after }) => after));
  });

  it("records each consonant that a join loses", () => {
    const sonority = englishConfig.phonology.sonority;
    const { generateWords } = createGenerator({
      ...englishConfig, phonology: { ...englishConfig.phonology, sonority: sonority && { ...sonority, equalSonorityDrop: 100, risingCodaDrop: 100 } },
    });
    const drops = generateWords(3_000, { seed: 1, syllableCount: 4, morphology: false, trace: true })
      .flatMap((word) => traced(word).structural.filter((entry) => entry.event === "boundaryDrop"));
    for (const { coda, dropped, onset, rightSyllableIndex } of drops) {
      expect(coda.split(" ").at(-1)).toBe(dropped);
      expect(onset).not.toBe("");
      expect([1, 2, 3]).toContain(rightSyllableIndex);
    }
    expect(new Set(drops.map(({ reason }) => reason))).toEqual(new Set(["equal-sonority", "rising-coda", "illegal-join", "medial-coda"]));
  });
});

describe("a traced stage", () => {
  const word = () => ({ syllables: readSounds(englishConfig, "ˈkæ.tə") });
  const replaceVowel = (syllables: Word["syllables"]) => {
    [syllables[1].nucleus, syllables[0].nucleus] = [syllables[0].nucleus, syllables[1].nucleus];
    return "done";
  };

  it("gives its own result, with or without a trace", () => {
    const [trace, own] = [emptyTrace(), word()];
    expect(traceStage(undefined, "swap", word(), () => 7)).toBe(7);
    expect(traceStage(trace, "swap", own, () => replaceVowel(own.syllables))).toBe("done");
    const syllable = (onset: string, nucleus: string, stress: "ˈ" | undefined) => ({ onset: [onset], nucleus: [nucleus], coda: [], stress });
    expect(trace.stages).toEqual([{
      name: "swap",
      before: [syllable("k", "æ", "ˈ"), syllable("t", "ə", undefined)],
      after: [syllable("k", "ə", "ˈ"), syllable("t", "æ", undefined)],
    }] satisfies StageSnapshot[]);
  });

  it("is not recorded when it throws", () => {
    const trace = emptyTrace();
    expect(() => traceStage(trace, "fail", word(), () => { throw new Error("boom"); })).toThrow("boom");
    expect(trace.stages).toEqual([]);
  });
});
