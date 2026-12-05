import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../index.js";

const incrementalConfig = {
  ...englishConfig,
  rootEngine: "legacy-weighted",
  generationWeights: {
    ...englishConfig.generationWeights,
    codaLength: { ...englishConfig.generationWeights.codaLength, rootFinal: undefined },
  },
};

function countCodaClusters(generator: ReturnType<typeof createGenerator>) {
  const counts = { final: { "n,s": 0, "t,s": 0 }, medial: { "n,s": 0, "t,s": 0 } };
  const rand = createSeededRng(99);
  for (let index = 0; index < 10_000; index++) {
    const { trace } = generator.generateWord({ rand, morphology: false, trace: true });
    const syllables = trace!.stages.find(stage => stage.name === "generateSyllables")!.after;
    for (const [i, { coda }] of syllables.entries()) {
      const tail = coda.slice(-2).join(",");
      if (tail === "n,s" || tail === "t,s") {
        const position = i === syllables.length - 1 ? "final" : "medial";
        counts[position][tail]++;
      }
    }
  }
  return counts;
}

describe("coda cluster weights in the incremental engine", () => {
  it("gives a uniform weight the same effect as identical positional weights", () => {
    const weights = { "n,s": 0.05, "t,s": 3 };
    const generator = (coda: NonNullable<typeof englishConfig.clusterWeights>["coda"]) =>
      createGenerator({ ...incrementalConfig, clusterWeights: { ...englishConfig.clusterWeights, coda } });
    const options = { seed: 17, morphology: false, trace: true };
    const uniform = generator(weights).generateWord(options);
    const positional = generator({ final: weights, nonFinal: weights }).generateWord(options);
    const unweighted = generator(undefined).generateWord(options);
    expect(uniform).toEqual(positional);
    const finalCoda = (word: typeof uniform) =>
      word.trace!.stages.find(stage => stage.name === "generateSyllables")!.after.at(-1)!.coda;
    expect(finalCoda(unweighted)).toEqual(["n", "s"]);
    expect(finalCoda(uniform)).toEqual(["n", "t"]);
  });

  it("suppresses final /ns/ more than medial /ns/ while retaining /ts/", () => {
    const weighted = countCodaClusters(createGenerator(incrementalConfig));
    const unweighted = countCodaClusters(createGenerator({
      ...incrementalConfig,
      clusterWeights: { ...englishConfig.clusterWeights, coda: undefined },
    }));

    expect(weighted.final["n,s"]).toBeGreaterThan(0);
    expect(weighted.final["n,s"]).toBeLessThan(unweighted.final["n,s"] * 0.4);
    expect(weighted.medial["n,s"]).toBeGreaterThan(unweighted.medial["n,s"] * 0.5);
    expect(weighted.medial["n,s"]).toBeLessThan(unweighted.medial["n,s"]);
    for (const position of ["final", "medial"] as const) {
      expect(weighted[position]["t,s"]).toBeGreaterThan(0);
      expect(weighted[position]["t,s"]).toBeLessThan(unweighted[position]["t,s"] * 1.2);
    }
  });
});
