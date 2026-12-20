import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, generateWords } from "../../index.js";
import type { MorphHiatusDecisionTrace } from "../../index.js";
import type { Word } from "../../types.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";

const decisions = (word: Word) =>
  word.trace!.structural.filter((event): event is MorphHiatusDecisionTrace => event.event === "morphHiatusDecision");

describe("morphological vowel adjacency", () => {
  it("preserves boundary vowels by default with no inserted bridge", () => {
    const english = generateWords(400, { seed: 3, trace: true, morphology: true });
    const fallbackEvents = english.flatMap(word => word.trace!.structural)
      .filter(event => event.event === "morphPrefixHiatusFallback" || event.event === "morphSuffixHiatusFallback");
    expect(fallbackEvents).toEqual([]);
    const preserved = english.flatMap(decisions);
    expect(preserved.length).toBeGreaterThan(0);
    expect(preserved.every(event => event.outcome === "preserved" && !event.fallbackEnabled)).toBe(true);
  });

  it("inserts configured /h/ bridges when fallback insertion is explicitly enabled", () => {
    const generator = createGenerator({
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        boundaryPolicy: {
          enablePrefixRootFallback: true,
          enableRootSuffixFallback: true,
          fallbackBridgeOnsets: [["h", 100]],
        },
      },
    });
    const inserted = Array.from({ length: 400 }, (_, seed) => generator.generateWord({ seed, trace: true, morphology: true }))
      .flatMap(word => decisions(word).filter(event => event.outcome === "inserted").map(event => ({ word, event })));
    expect(inserted.length).toBeGreaterThan(0);
    for (const { word, event } of inserted) {
      expect(event.inserted).toBe("h");
      expect(word.syllables[event.rightSyllableIndex].onset[0].sound).toBe("h");
    }
  });

  it("reports an enabled fallback with no usable bridge separately", () => {
    const generator = createGenerator({
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        boundaryPolicy: {
          enablePrefixRootFallback: true,
          enableRootSuffixFallback: true,
          fallbackBridgeOnsets: [],
        },
      },
    });
    const reported = Array.from({ length: 400 }, (_, seed) => generator.generateWord({ seed, trace: true, morphology: true }))
      .flatMap(word => decisions(word).filter(event => event.outcome === "no-bridge-candidate"));
    expect(reported.length).toBeGreaterThan(0);
    expect(reported.every(event => event.fallbackEnabled)).toBe(true);
  });

  it("keeps tracing observational for output and stage draws", () => {
    for (let seed = 20260926; seed < 20260926 + 500; seed++) {
      expectSameWordsAndDraws(() => generateWord({ seed, trace: true }), () => generateWord({ seed }), `seed ${seed}`);
    }
  });
});
