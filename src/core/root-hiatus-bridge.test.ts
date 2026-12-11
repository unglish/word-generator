/**
 * A root hiatus bridge must survive the root repairs (#544). The legacy
 * engine's fallback used to insert /h/ after an open /ʌ/ or /ʊ/, and
 * repairHAfterBackVowel then dropped it, so the hiatus came back unrecorded.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import { DEFAULT_ROOT_REPAIRS, type LanguageConfig } from "../config/language.js";
import type { Word } from "../types.js";
import { findExample } from "../test-support/find-example.js";

/** Legacy English without the plan guard, so open boundaries reach the fallback often. */
function legacyWithOpenBoundaries(overrides: Partial<LanguageConfig> = {}): LanguageConfig {
  return {
    ...englishConfig,
    rootEngine: "legacy-weighted",
    hiatusPolicy: { ...englishConfig.hiatusPolicy!, planGuardProbability: 0 },
    ...overrides,
  };
}

const options = { morphology: false, syllableCount: 3 } as const;

function structural<E extends string>(word: Word, event: E) {
  return word.trace!.structural.filter(
    (entry): entry is Extract<typeof entry, { event: E }> => entry.event === event,
  );
}

/** The legacy engine's root right after boundary adjustment and hiatus bridging. */
function bridgedRoot(word: Word) {
  return word.trace!.stages.find(stage => stage.name === "generateSyllables")!.after;
}

function isOpenBoundary(word: Word, rightSyllableIndex: number): boolean {
  const root = word.lexical!.root;
  return root[rightSyllableIndex - 1].coda.length === 0 && root[rightSyllableIndex].onset.length === 0;
}

describe("root hiatus bridge", () => {
  it("keeps every inserted bridge in the final root", () => {
    const generator = createGenerator(legacyWithOpenBoundaries());
    const lost: string[] = [];
    let bridges = 0;
    for (let seed = 0; seed < 400; seed++) {
      const word = generator.generateWord({ ...options, seed, trace: true });
      for (const event of structural(word, "vowelHiatusFallback")) {
        bridges++;
        if (isOpenBoundary(word, event.rightSyllableIndex)) lost.push(`${seed} /${word.pronunciation}/`);
      }
    }
    expect(bridges).toBeGreaterThan(0);
    expect(lost).toEqual([]);
  });

  it("keeps the hiatus, and says so, where the root repairs would drop an /h/ bridge", () => {
    const generator = createGenerator(legacyWithOpenBoundaries());
    const { word } = findExample(w => structural(w, "vowelHiatusKept").length > 0, {
      generator, options, limit: 400, property: "a root hiatus kept without a bridge",
    });
    const [kept] = structural(word, "vowelHiatusKept");
    expect(["ʌ", "ʊ"]).toContain(kept.leftNucleus.at(-1));
    expect(kept.rightSyllableIndex).toBe(kept.leftSyllableIndex + 1);
    expect(isOpenBoundary(word, kept.rightSyllableIndex)).toBe(true);
    expect(word.trace!.repairs.map(r => r.rule)).not.toContain("repairHAfterBackVowel");
  });

  it("bridges with /h/ after a back vowel when the root repairs keep it", () => {
    const generator = createGenerator(legacyWithOpenBoundaries({
      rootRepairs: DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel"),
    }));
    const { word } = findExample(w => structural(w, "vowelHiatusFallback").some(event =>
      ["ʌ", "ʊ"].includes(bridgedRoot(w)[event.leftSyllableIndex].nucleus.at(-1)!)), {
      generator, options, limit: 1500, property: "an /h/ bridge after an open back vowel",
    });
    const [bridged] = structural(word, "vowelHiatusFallback");
    expect(bridged.inserted).toBe("h");
    expect(isOpenBoundary(word, bridged.rightSyllableIndex)).toBe(false);
    expect(structural(word, "vowelHiatusKept")).toEqual([]);
  });
});
