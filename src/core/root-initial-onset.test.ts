import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWord } from "../index.js";
import type { GenerationWeights, RootVowelPairs } from "../config/language.js";
import type { Phoneme } from "../types.js";
import { findExample } from "../test-support/find-example.js";
import reference from "../../evaluation/corpus/stage-references.json";
import { lengthTotalVariationPct } from "./stage-quality.js";

const { generationWeights } = englishConfig;

function generator(
  onsetLength: GenerationWeights["onsetLength"],
  vowelPairs?: RootVowelPairs,
) {
  return createGenerator({
    ...englishConfig,
    hiatusPolicy: { ...englishConfig.hiatusPolicy!, vowelPairs },
    phonemeLengthWeights: [[7, 1]],
    phonemeToSyllableWeights: { 7: [[2, 1]] },
    generationWeights: {
      ...generationWeights,
      onsetLength,
      codaLength: {
        ...generationWeights.codaLength,
        rootFinal: { counts: { "n,t": 1 }, lengths: { 2: { 7: [[0, 1], [2, 1]] } } },
      },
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

  it("brings the full initial-onset distribution of common root lengths near the reference", () => {
    const sizes = [2, 3] as const;
    const counts: Record<number, Record<string, number>> = { 2: {}, 3: {} };
    const rand = createSeededRng(101601885);
    for (let i = 0; i < 10_000; i++) {
      const { lexical } = generateWord({ rand });
      const root = lexical!.root;
      const row = counts[root.length];
      if (!row) continue;
      const onsetLength = root[0].onset.length;
      row[onsetLength] = (row[onsetLength] ?? 0) + 1;
    }

    for (const size of sizes) {
      expect(lengthTotalVariationPct(counts[size], reference.roots.initialOnsetLengths[size]), `root syllables: ${size}`)
        .toBeLessThan(3.5);
    }
  });
});

describe("English /ð/ at the start of a word (#511)", () => {
  const { onset, nucleus, coda } = englishConfig.phonemeMaps;

  it("holds for the default engine at its word edge", () => {
    // /ð/ is too rare on the fitted engine to witness, so /s/ stands in for it.
    const s = englishConfig.phonemes.find(p => p.sound === "s")!;
    const silent = { ...s, startWord: 0 };
    const swap = (p: Phoneme) => (p === s ? silent : p);
    const swapMap = (map: Map<string, Phoneme[]>) => new Map([...map].map(([sound, phones]) => [sound, phones.map(swap)]));
    const noInitialS = createGenerator({
      ...englishConfig,
      phonemes: englishConfig.phonemes.map(swap),
      phonemeMaps: { onset: swapMap(onset), nucleus: swapMap(nucleus), coda: swapMap(coda) },
    });
    const openings = (generator: typeof noInitialS) => Array.from({ length: 200 }, (_, seed) =>
      generator.generateWord({ seed, morphology: false }).syllables[0].onset[0]?.sound);

    expect(openings(createGenerator(englishConfig))).toContain("s");
    expect(openings(noInitialS)).not.toContain("s");
  });

  it("still occurs inside default English words", () => {
    const { word } = findExample(
      candidate => candidate.syllables.slice(1).some(s => s.onset[0]?.sound === "ð"),
      { property: "a /ð/ onset after the first syllable", limit: 2_000 },
    );
    expect(word.pronunciation).toContain("ð");
  });
});
