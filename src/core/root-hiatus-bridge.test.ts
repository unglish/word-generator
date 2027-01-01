import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import type { LanguageConfig } from "../config/language.js";
import type { Word } from "../types.js";

function withOpenBoundaries(overrides: Partial<LanguageConfig> = {}): LanguageConfig {
  return {
    ...englishConfig,
    root: {
      ...englishConfig.root,
      hiatusPolicy: { ...englishConfig.root.hiatusPolicy!, planGuardProbability: 0 },
    },
    ...overrides,
  };
}

const options = { morphology: false, syllableCount: 3 } as const;

function structural<E extends string>(word: Word, event: E) {
  return word.trace!.structural.filter(
    (entry): entry is Extract<typeof entry, { event: E }> => entry.event === event,
  );
}

function isOpenBoundary(word: Word, rightSyllableIndex: number): boolean {
  const root = word.lexical!.root;
  return root[rightSyllableIndex - 1].coda.length === 0 && root[rightSyllableIndex].onset.length === 0;
}

describe("root hiatus bridge", () => {
  it("keeps every inserted bridge in the final root", () => {
    const generator = createGenerator(withOpenBoundaries());
    const lost: string[] = [];
    let bridges = 0;
    for (let seed = 0; seed < 400; seed++) {
      const word = generator.generateWord({ ...options, seed, trace: true });
      for (const event of structural(word, "vowelHiatusFallback")) {
        bridges++;
        expect(event.leftSyllableIndex).toBe(event.rightSyllableIndex - 1);
        if (isOpenBoundary(word, event.rightSyllableIndex)) lost.push(`${seed} /${word.pronunciation}/`);
      }
    }
    expect(bridges).toBeGreaterThan(0);
    expect(lost).toEqual([]);
  });

  it("adds no bridge the config drops there", () => {
    const vowels = englishConfig.phonology.phonemes.filter(({ nucleus }) => nucleus !== undefined).map(({ sound }) => sound);
    const bridges = (config: LanguageConfig) => {
      const generator = createGenerator(config);
      return Array.from({ length: 400 }, (_, seed) => generator.generateWord({ ...options, seed, trace: true }))
        .flatMap((word) => structural(word, "vowelHiatusFallback")).length;
    };
    expect(bridges(withOpenBoundaries())).toBeGreaterThan(0);
    expect(bridges(withOpenBoundaries({ phonology: { ...englishConfig.phonology, medialOnsetDrops: [{ onset: "h", afterOpen: vowels }] } }))).toBe(0);
  });
});
