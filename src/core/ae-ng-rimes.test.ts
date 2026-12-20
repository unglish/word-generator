import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import type { SyllableSnapshot } from "./trace.js";
import type { Word } from "../types.js";

function generatedSyllables(word: Word) {
  const stage = word.trace?.stages.find(candidate => candidate.name === "generateSyllables");
  if (!stage) throw new Error("Missing generation-stage trace.");
  return stage.after;
}

describe("supported TRAP plus velar-nasal rimes", () => {
  const trapVelarRime = (syllable: SyllableSnapshot) => syllable.nucleus.includes("æ") && syllable.coda.includes("ŋ");
  const exact = (syllable: SyllableSnapshot) => trapVelarRime(syllable) && syllable.coda.length === 1;
  const extended = (syllable: SyllableSnapshot) => trapVelarRime(syllable) && syllable.coda.length > 1;
  const monosyllable = { syllableCount: 1, morphology: false };

  it.each([
    { property: "an exact /æŋ/ monosyllable", rime: exact, options: monosyllable },
    { property: "an /æŋ/ monosyllable with an extended coda", rime: extended, options: monosyllable, limit: 7_000 },
    { property: "an /æŋ/ syllable in a default lexicon word", rime: trapVelarRime, options: {} },
  ])("samples $property during initial syllable generation", ({ property, rime, options, limit = 2_000 }) => {
    const { word } = findExample(candidate => generatedSyllables(candidate).some(rime), { property, limit, options });
    const syllable = generatedSyllables(word).find(rime)!;
    expect(syllable.nucleus).toEqual(["æ"]);
    expect(syllable.coda[0]).toBe("ŋ");
  });

  it("bans /æŋ/ when configured in bannedNucleusCodaCombinations", () => {
    const generator = createGenerator({
      ...englishConfig,
      codaConstraints: {
        ...englishConfig.codaConstraints,
        bannedNucleusCodaCombinations: [
          ...(englishConfig.codaConstraints?.bannedNucleusCodaCombinations ?? []),
          { nucleus: ["æ"], coda: ["ŋ"] },
        ],
      },
    });
    for (let seed = 0; seed < 300; seed++) {
      const syllables = generator.generateWord({ seed, morphology: false }).lexical!.root;
      for (const s of syllables) {
        expect(s.nucleus.some(p => p.sound === "æ") && s.coda.some(p => p.sound === "ŋ")).toBe(false);
      }
    }
  });
});
