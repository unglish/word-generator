import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "../../config/builtin-ids.js";
import { searchSeeds } from "../../test-support/find-example.js";

const candidate = { ...englishConfig, root: { ...englishConfig.root, engine: JOINT_RIME_ONSET_ENGINE_ID } };
const bare = { morphology: false, trace: true } as const;

describe("joint-rime-onset variety rules", () => {
  it("honors a coda phoneme ban and restricts initial and medial onset draws", () => {
    const { generateWord } = createGenerator({
      ...candidate,
      phonology: {
        ...candidate.phonology,
        codaConstraints: { ...candidate.phonology.codaConstraints, bannedCodas: ["n"] },
        clusterLimits: { ...candidate.phonology.clusterLimits!, attestedOnsets: [["s", "t"]] },
      },
    });
    // Without them, about 28 words in 100 have an /n/ coda and as many have another onset cluster.
    const words = Array.from({ length: 30 }, (_, seed) => generateWord({ ...bare, seed }));
    for (const word of words) {
      const stage = word.trace!.stages.find(stage => stage.name === "engineDraws")!;
      for (const { onset, coda } of stage.after) {
        expect(coda).not.toContain("n");
        expect(onset.length <= 1 || onset.join(",") === "s,t").toBe(true);
      }
      for (const syllable of word.lexical!.root) {
        expect(syllable.coda.map(phone => phone.sound)).not.toContain("n");
      }
    }
  });

  it("uses the audited final inventory and filters it by hard constraints", () => {
    const two = { 1: { 3: [[2, 1]] as const } };
    const { generateWord } = createGenerator({
      ...candidate,
      targets: {
        ...candidate.targets,
        phonemeLengthWeights: [[3, 1]],
        phonemeToSyllableWeights: { 3: [[1, 1]] },
      },
      phonology: {
        ...candidate.phonology,
        invalidClusters: { ...candidate.phonology.invalidClusters, coda: ["nt"] },
        clusterLimits: { ...candidate.phonology.clusterLimits!, attestedCodas: [["s", "k"]] },
      },
      root: {
        ...candidate.root,
        generationWeights: {
          ...candidate.root.generationWeights,
          codaLength: {
            ...candidate.root.generationWeights.codaLength,
            rootFinal: { counts: { "n,t": 100, "g,z": 100, "k,t": 1 }, lengths: two },
          },
        },
      },
    });
    for (let seed = 0; seed < 25; seed++) {
      const word = generateWord({ ...bare, seed });
      expect(word.lexical!.root[0].coda.map(phone => phone.sound)).toEqual(["k", "t"]);
    }
  });

  it("uses a legal shorter final coda when every planned-length coda is prohibited", () => {
    const { generateWord } = createGenerator({
      ...candidate,
      targets: {
        ...candidate.targets,
        phonemeLengthWeights: [[3, 1]],
        phonemeToSyllableWeights: { 3: [[1, 1]] },
      },
      phonology: {
        ...candidate.phonology,
        codaConstraints: { ...candidate.phonology.codaConstraints, bannedCodas: ["n"] },
      },
      root: {
        ...candidate.root,
        generationWeights: {
          ...candidate.root.generationWeights,
          codaLength: {
            ...candidate.root.generationWeights.codaLength,
            rootFinal: { counts: { "n,t": 100, m: 1 }, lengths: { 1: { 3: [[2, 1]] } } },
          },
        },
      },
    });
    for (let seed = 0; seed < 20; seed++) {
      const word = generateWord({ ...bare, seed });
      expect(word.trace!.stages.find(stage => stage.name === "engineDraws")!.after[0].coda).toEqual(["m"]);
    }
  });

  it("applies the configured /l/ dissimilation when drawing a coda", () => {
    const weighted = createGenerator(candidate);
    const unrestricted = createGenerator({
      ...candidate,
      root: {
        ...candidate.root,
        rootRepetition: { ...candidate.root.rootRepetition, matchingCodaOverrides: { l: 1 } },
      },
    });
    const firstDraw = (generator: typeof weighted, seed: number) =>
      generator.generateWord({ ...bare, seed }).trace!.stages.find(stage => stage.name === "engineDraws")!.after[0];
    const dissimilated = searchSeeds(
      { property: "an unrestricted /l/ coda after an /l/ onset whose weighted draw keeps the onset and nucleus", limit: 3_000 },
      seed => {
        const free = firstDraw(unrestricted, seed);
        const dissimilated = firstDraw(weighted, seed);
        return free.onset.at(-1) === "l" && free.coda[0] === "l"
          && dissimilated.onset.join() === free.onset.join() && dissimilated.nucleus.join() === free.nucleus.join()
          ? dissimilated
          : undefined;
      },
    );
    expect(dissimilated.coda[0]).not.toBe("l");
  });

  it("respects a generic coda inventory when no audited final profile is configured", () => {
    const { generateWord } = createGenerator({
      ...candidate,
      phonology: {
        ...candidate.phonology,
        clusterLimits: { ...candidate.phonology.clusterLimits!, attestedCodas: [["k", "s"]] },
      },
      root: {
        ...candidate.root,
        generationWeights: {
          ...candidate.root.generationWeights,
          codaLength: { ...candidate.root.generationWeights.codaLength, rootFinal: undefined },
        },
      },
    });
    const words = Array.from({ length: 100 }, (_, seed) => generateWord({ ...bare, seed }));
    const multiCodas = words.flatMap(word => word.lexical!.root.map(s => s.coda.map(phone => phone.sound)))
      .filter(coda => coda.length > 1);
    expect(multiCodas.length).toBeGreaterThan(0);
    expect(new Set(multiCodas.map(coda => coda.join(",")))).toEqual(new Set(["k,s"]));
  });
});
