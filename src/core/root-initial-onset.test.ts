import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import type { GenerationWeights, RootVowelPairs } from "../config/language.js";

const { generationWeights } = englishConfig.root;

function generator(
  onsetLength: GenerationWeights["onsetLength"],
  vowelPairs?: RootVowelPairs,
) {
  return createGenerator({
    ...englishConfig,
    root: {
      ...englishConfig.root,
      hiatusPolicy: { ...englishConfig.root.hiatusPolicy!, vowelPairs },
      generationWeights: {
        ...generationWeights,
        onsetLength,
        codaLength: {
          ...generationWeights.codaLength,
          rootFinal: { counts: { "n,t": 1 }, lengths: { 2: { 7: [[0, 1], [2, 1]] } } },
        },
      },
    },
    targets: {
      ...englishConfig.targets,
      phonemeLengthWeights: [[7, 1]],
      phonemeToSyllableWeights: { 7: [[2, 1]] },
    },
  });
}

describe("root-initial onset lengths", () => {
  it.each<[string, RootVowelPairs | undefined, string]>([
    ["reserves a consonant for the medial boundary without a vowel pair table", undefined, "2:2"],
    ["may spend every consonant on the edges when the boundary can be a vowel pair", { 2: { 0: { "1": 1 } } }, "3:2"],
  ])("locks eligible root edges and %s", (_, vowelPairs, closedEdges) => {
    const gen = generator({
      ...generationWeights.onsetLength,
      rootInitial: { 2: { 7: { 0: [[0, 1]], 2: [[2, 1], [3, 1000]] } } },
    }, vowelPairs);

    const edges = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      const word = gen.generateWord({ seed, morphology: false, trace: true });
      const plans = word.trace!.syllablePlans!;
      expect(plans).toHaveLength(2);
      expect(plans.reduce((phones, { onsetLength, codaLength }) => phones + onsetLength + codaLength + 1, 0))
        .toBe(7);
      edges.add(`${plans[0].onsetLength}:${plans[1].codaLength}`);
    }
    expect(edges).toEqual(new Set(["0:0", closedEdges]));
  });

  it("rejects an onset weight that exceeds its joint consonant budget", () => {
    expect(() => generator({
      ...generationWeights.onsetLength,
      rootInitial: { 2: { 7: { 2: [[4, 1]] } } },
    })).toThrow(/invalid onset length or count/);
  });
});
