import { describe, expect, it } from "vitest";
import {
  createGenerator, englishConfig, type LanguageConfig, type RootRepairId, type WordTrace,
} from "../index.js";
import { findExample } from "../test-support/find-example.js";

const options = { morphology: false, trace: true } as const;

function stagesThroughStress(trace: WordTrace): string[] {
  const names = trace.stages.map(stage => stage.name);
  return names.slice(names.indexOf("generateSyllables"), names.indexOf("applyStress") + 1);
}

describe("root repairs on joint-rime-onset", () => {
  const config = englishConfig;
  const sample = { ...options, seed: 901566 };

  it("replays the historical sequence when the config omits rootRepairs", () => {
    const oldConfig = { ...config };
    delete oldConfig.root.rootRepairs;
    const word = createGenerator(oldConfig).generateWord(sample);
    expect(stagesThroughStress(word.trace!)).toEqual([
      "generateSyllables", "repairClusters", "repairFinalCoda", "repairClusterShape",
      "repairHAfterBackVowel", "applyStress",
    ]);
    expect(word).toEqual(createGenerator(config).generateWord(sample));
  });

  it("runs only the repairs selected at generator creation, in the requested order", () => {
    const rootRepairs: RootRepairId[] = ["repairClusterShape", "repairClusters"];
    const generator = createGenerator({ ...config, root: { ...config.root, rootRepairs } });
    rootRepairs.reverse();
    const word = generator.generateWord(sample);
    expect(stagesThroughStress(word.trace!)).toEqual([
      "generateSyllables", "repairClusterShape", "repairClusters", "applyStress",
    ]);
  });

  it("runs stress immediately after generation for an empty list", () => {
    const word = createGenerator({ ...config, root: { ...config.root, rootRepairs: [] } }).generateWord(sample);
    expect(stagesThroughStress(word.trace!)).toEqual(["generateSyllables", "applyStress"]);
  });
});

describe("configured repairs in the selected root", () => {
  it("moves the fitted engine's /θ/ drop to its configured place in the sequence", () => {
    const thetaDrop = (trace: WordTrace) => {
      const early = trace.stages.find(stage => stage.name === "repairClusters");
      return early?.before.findIndex((syllable, i) => syllable.coda.join() === "θ" && early.after[i].coda.length === 0) ?? -1;
    };
    const { word, options: sample } = findExample(({ trace }) => thetaDrop(trace!) >= 0, {
      property: "a /θ/ coda dropped by repairClusters", firstSeed: 25_000, limit: 6_000, options: { morphology: false },
    });
    const normal = word.trace!;
    const index = thetaDrop(normal);
    const reordered = createGenerator({
      ...englishConfig, root: { ...englishConfig.root, rootRepairs: ["repairClusterShape", "repairClusters"] },
    }).generateWord(sample).trace!;
    expect(normal.selection!.selectedAttempt).toBe(reordered.selection!.selectedAttempt);
    const early = normal.stages.find(stage => stage.name === "repairClusters")!;
    const shape = reordered.stages.find(stage => stage.name === "repairClusterShape")!;
    const late = reordered.stages.find(stage => stage.name === "repairClusters")!;
    expect(normal.stages.find(stage => stage.name === "repairClusterShape")!.before[index].coda).toEqual([]);
    expect(shape.after[index].coda).toEqual(["θ"]);
    expect(late.before).toEqual(early.before);
    expect(late.after).toEqual(early.after);
  });
});

describe("onsets dropped after an open syllable", () => {
  /** Vowels of open syllables that a lone /h/ follows inside a root. */
  const vowelsBeforeH = (config: LanguageConfig) => new Set(createGenerator(config)
    .generateWords(6_000, { seed: 1, morphology: false, syllableCount: 2 }).map(({ lexical }) => lexical!.root)
    .filter(([first, second]) => !first.coda.length && second.onset.map(({ sound }) => sound).join() === "h")
    .map(([first]) => first.nucleus[0].sound));

  it("drops the onsets the config names after the vowels it names", () => {
    const english = vowelsBeforeH(englishConfig);
    expect(english).toContain("i:");
    expect(english).not.toContain("ʌ");
    const other = vowelsBeforeH({ ...englishConfig, phonology: { ...englishConfig.phonology, medialOnsetDrops: [{ onset: "h", afterOpen: ["i:"] }] } });
    expect(other).not.toContain("i:");
    expect(other).toContain("ʌ");
  });
});

describe("root repair configuration errors", () => {
  it("rejects a dropped onset or a vowel the inventory lacks", () => {
    const withDrop = (onset: string, afterOpen: string[]) => () =>
      createGenerator({ ...englishConfig, phonology: { ...englishConfig.phonology, medialOnsetDrops: [{ onset, afterOpen }] } });
    expect(withDrop("?", ["ʌ"])).toThrow("medialOnsetDrops[0].onset contains unknown phoneme");
    expect(withDrop("h", ["?"])).toThrow("medialOnsetDrops[0].afterOpen contains unknown phoneme");
  });

  it("names the invalid entry before generating any words", () => {
    const rootRepairs = ["repairFinalCoda", "repairDoesNotExist"] as unknown as RootRepairId[];
    expect(() => createGenerator({ ...englishConfig, root: { ...englishConfig.root, rootRepairs } })).toThrow(
      "rootRepairs[1] has unknown repair \"repairDoesNotExist\"",
    );
  });

  it("rejects a scalar repair ID from a JavaScript caller", () => {
    const rootRepairs = "repairClusters" as unknown as RootRepairId[];
    expect(() => createGenerator({ ...englishConfig, root: { ...englishConfig.root, rootRepairs } })).toThrow("rootRepairs must be an array");
  });
});
