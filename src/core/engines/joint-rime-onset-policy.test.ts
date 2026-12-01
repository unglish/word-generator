import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";

const candidate = { ...englishConfig, rootEngine: JOINT_RIME_ONSET_ENGINE_ID };
const bare = { mode: "lexicon", morphology: false, trace: true } as const;

describe("joint-rime-onset variety rules", () => {
  it("honors a coda phoneme ban and restricts initial and medial onset draws", () => {
    const { generateWord } = createGenerator({
      ...candidate,
      codaConstraints: { ...candidate.codaConstraints, bannedCodas: ["n"] },
      clusterLimits: { ...candidate.clusterLimits!, attestedOnsets: [["s", "t"]] },
    });
    // Seeds 0 and 11 formerly produced /tr/ and a medial /n/ coda.
    const words = [0, 11, 14].map(seed => generateWord({ ...bare, seed }));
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

  it("uses each mode's audited final inventory and filters it by hard constraints", () => {
    const two = { 1: { 3: [[2, 1]] as const } };
    const { generateWord } = createGenerator({
      ...candidate,
      phonemeLengthWeights: { lexicon: [[3, 1]], text: [[3, 1]] },
      phonemeToSyllableWeights: { lexicon: { 3: [[1, 1]] }, text: { 3: [[1, 1]] } },
      invalidClusters: { ...candidate.invalidClusters, coda: ["nt"] },
      clusterLimits: { ...candidate.clusterLimits!, attestedCodas: [["s", "k"]] },
      generationWeights: {
        ...candidate.generationWeights,
        codaLength: {
          ...candidate.generationWeights.codaLength,
          rootFinalByMode: {
            lexicon: { counts: { "n,t": 100, "g,z": 100, "k,t": 1 }, lengths: two },
            text: { counts: { "b,z": 100, "n,d": 1 }, lengths: two },
          },
        },
      },
    });
    for (const mode of ["lexicon", "text"] as const) {
      const expected = mode === "text" ? ["n", "d"] : ["k", "t"];
      for (let seed = 0; seed < 25; seed++) {
        const word = generateWord({ ...bare, mode, seed });
        expect(word.lexical!.root[0].coda.map(phone => phone.sound)).toEqual(expected);
      }
    }
  });

  it("uses a legal shorter final coda when every planned-length coda is prohibited", () => {
    const { generateWord } = createGenerator({
      ...candidate,
      phonemeLengthWeights: { ...candidate.phonemeLengthWeights, lexicon: [[3, 1]] },
      phonemeToSyllableWeights: { ...candidate.phonemeToSyllableWeights, lexicon: { 3: [[1, 1]] } },
      codaConstraints: { ...candidate.codaConstraints, bannedCodas: ["n"] },
      generationWeights: {
        ...candidate.generationWeights,
        codaLength: {
          ...candidate.generationWeights.codaLength,
          rootFinalByMode: {
            lexicon: { counts: { "n,t": 100, m: 1 }, lengths: { 1: { 3: [[2, 1]] } } },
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
    const weighted = createGenerator(candidate).generateWord({ ...bare, seed: 17 });
    const unrestricted = createGenerator({
      ...candidate,
      rootRepetition: { ...candidate.rootRepetition, matchingCodaOverrides: { l: 1 } },
    }).generateWord({ ...bare, seed: 17 });
    const firstDraw = (word: typeof weighted) =>
      word.trace!.stages.find(stage => stage.name === "engineDraws")!.after[0];
    expect(firstDraw(unrestricted)).toMatchObject({ onset: ["b", "l"], nucleus: ["ʌ"], coda: ["l", "p"] });
    expect(firstDraw(weighted)).toMatchObject({ onset: ["b", "l"], nucleus: ["ʌ"], coda: ["m", "p"] });
  });

  it("respects a generic coda inventory when the mode has no audited final profile", () => {
    const { generateWord } = createGenerator({
      ...candidate,
      clusterLimits: { ...candidate.clusterLimits!, attestedCodas: [["k", "s"]] },
    });
    const words = Array.from({ length: 100 }, (_, seed) => generateWord({ ...bare, mode: "text", seed }));
    const multiCodas = words.flatMap(word => word.lexical!.root.map(s => s.coda.map(phone => phone.sound)))
      .filter(coda => coda.length > 1);
    expect(multiCodas.length).toBeGreaterThan(0);
    expect(new Set(multiCodas.map(coda => coda.join(",")))).toEqual(new Set(["k,s"]));
  });
});
