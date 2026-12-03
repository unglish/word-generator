import { describe, expect, it } from "vitest";
import {
  createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig, type RootRepairId, type WordTrace,
} from "../index.js";

const options = { mode: "lexicon", morphology: false, trace: true } as const;
const legacy = { ...englishConfig, rootEngine: "legacy-weighted" };

function stagesThroughStress(trace: WordTrace): string[] {
  const names = trace.stages.map(stage => stage.name);
  return names.slice(names.indexOf("generateSyllables"), names.indexOf("applyStress") + 1);
}

describe.each(["joint-rime-onset", "legacy-weighted"])("root repairs on %s", rootEngine => {
  const config = { ...englishConfig, rootEngine };
  const sample = { ...options, seed: 901566 };

  it("replays the historical sequence when the config omits rootRepairs", () => {
    const oldConfig = { ...config };
    delete oldConfig.rootRepairs;
    const word = createGenerator(oldConfig).generateWord(sample);
    expect(stagesThroughStress(word.trace!)).toEqual([
      "generateSyllables", "repairClusters", "repairFinalCoda", "repairClusterShape",
      "repairHAfterBackVowel", "applyStress",
    ]);
    expect(word).toEqual(createGenerator(config).generateWord(sample));
  });

  it("runs only the repairs selected at generator creation, in the requested order", () => {
    const rootRepairs: RootRepairId[] = ["repairClusterShape", "repairClusters"];
    const generator = createGenerator({ ...config, rootRepairs });
    rootRepairs.reverse();
    const word = generator.generateWord(sample);
    expect(stagesThroughStress(word.trace!)).toEqual([
      "generateSyllables", "repairClusterShape", "repairClusters", "applyStress",
    ]);
  });

  it("runs stress immediately after generation for an empty list", () => {
    const word = createGenerator({ ...config, rootRepairs: [] }).generateWord(sample);
    expect(stagesThroughStress(word.trace!)).toEqual(["generateSyllables", "applyStress"]);
  });
});

describe("configured repairs in the selected root", () => {
  it("drops legacy /h/ after /ʊ/ under the English config", () => {
    const word = createGenerator(legacy).generateWord({ ...options, seed: 901566 });
    expect(word.written.clean).toBe("egikiduil");
    expect(word.trace!.repairs).toContainEqual({
      rule: "repairHAfterBackVowel", before: "h", after: "", detail: "dropped /h/ onset after /ʊ/ at syl 3→4",
    });
  });

  it("preserves legacy /h/ on the same root attempt when that repair is omitted", () => {
    const sample = { ...options, seed: 914390 };
    const withHRepair = createGenerator(legacy).generateWord(sample);
    const withoutHRepair = createGenerator({
      ...legacy, rootRepairs: DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel"),
    }).generateWord(sample);

    expect(withHRepair.trace!.selection!.selectedAttempt).toBe(2);
    expect(withoutHRepair.trace!.selection!.selectedAttempt).toBe(2);
    const repair = withHRepair.trace!.stages.find(stage => stage.name === "repairHAfterBackVowel")!;
    expect(repair.before[3]).toMatchObject({ nucleus: ["ʌ"], coda: [] });
    expect(repair.before[4].onset).toEqual(["h"]);
    expect(repair.after[4].onset).toEqual([]);
    const stress = withoutHRepair.trace!.stages.find(stage => stage.name === "applyStress")!;
    expect(stress.before).toEqual(repair.before);
    expect(withHRepair.written.clean).toBe("enuggiro");
    expect(withoutHRepair.written.clean).toBe("enuggiroho");
  });

  it("moves the fitted engine's /θ/ drop to its configured place in the sequence", () => {
    const sample = { ...options, seed: 61 };
    const normal = createGenerator(englishConfig).generateWord(sample).trace!;
    const reordered = createGenerator({
      ...englishConfig, rootRepairs: ["repairClusterShape", "repairClusters"],
    }).generateWord(sample).trace!;
    expect(normal.selection!.selectedAttempt).toBe(reordered.selection!.selectedAttempt);
    const early = normal.stages.find(stage => stage.name === "repairClusters")!;
    const shape = reordered.stages.find(stage => stage.name === "repairClusterShape")!;
    const late = reordered.stages.find(stage => stage.name === "repairClusters")!;
    expect(early.before[1].coda).toEqual(["θ"]);
    expect(early.before[2].onset).toEqual(["b"]);
    expect(early.after[1].coda).toEqual([]);
    expect(normal.stages.find(stage => stage.name === "repairClusterShape")!.before[1].coda).toEqual([]);
    expect(shape.after[1].coda).toEqual(["θ"]);
    expect(late.before).toEqual(early.before);
    expect(late.after).toEqual(early.after);
  });
});

describe("root repair configuration errors", () => {
  it("names the invalid entry before generating any words", () => {
    const rootRepairs = ["repairFinalCoda", "repairDoesNotExist"] as unknown as RootRepairId[];
    expect(() => createGenerator({ ...englishConfig, rootRepairs })).toThrow(
      "rootRepairs[1] has unknown repair \"repairDoesNotExist\"",
    );
  });

  it("rejects a scalar repair ID from a JavaScript caller", () => {
    const rootRepairs = "repairClusters" as unknown as RootRepairId[];
    expect(() => createGenerator({ ...englishConfig, rootRepairs })).toThrow("rootRepairs must be an array");
  });
});
