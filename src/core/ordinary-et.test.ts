import { describe, expect, it } from "vitest";
import { createSeededRng, englishConfig, generateWord } from "../index.js";
import { readSounds } from "../test-support/suffix-joiner.js";
import type { Word } from "../types.js";
import { configSections } from "./config-sections.js";
import type { GraphemeTrace } from "./trace.js";
import "./writers/builtin.js";
import { createWriter } from "./writers/registry.js";

type Boundary = "same-rime" | "cross-syllable" | "other";

function boundaryOf(vowel: GraphemeTrace, next: GraphemeTrace): Boundary {
  if (vowel.syllableIndex !== next.syllableIndex) return "cross-syllable";
  return vowel.position === "nucleus" && next.position === "coda" ? "same-rime" : "other";
}

/** False for the second sound of a two-sound letter group (e.g. /jɛ/ as e), which gets an empty unit. */
function ownsChoice(choice: GraphemeTrace): boolean {
  return choice.candidates.length > 0;
}

/** Every /ɛ/ grapheme choice directly followed by /t/, with its boundary. */
function etPairs(word: Word): { vowel: GraphemeTrace; boundary: Boundary }[] {
  const choices = word.trace!.graphemeSelections;
  return choices.flatMap((choice, i) => choice.phoneme === "ɛ" && ownsChoice(choice) && choices[i + 1]?.phoneme === "t"
    ? [{ vowel: choice, boundary: boundaryOf(choice, choices[i + 1]) }]
    : []);
}

const writer = createWriter(configSections(englishConfig).spelling);

describe("ordinary e before /t/", () => {
  it.each([
    ["ˈswɛt", ["swet", "sweat"]], ["ˈwɛ.tɚ", ["weter", "weater"]],
  ])("writes /%s/ with e and with ea", (sounds, expected) => {
    const rand = createSeededRng(1);
    const syllables = readSounds(englishConfig, sounds);
    const written = Array.from({ length: 1_000 }, () => writer.write({ syllables, rand }).written.clean);
    expect(written).toEqual(expect.arrayContaining(expected));
  });

  it("keeps e available and common in every /ɛ/+/t/ choice", () => {
    const rand = createSeededRng(42);
    const pairs = Array.from({ length: 10_000 }, () => generateWord({ rand, morphology: false, trace: true }))
      .flatMap(etPairs);
    expect(pairs.length).toBeGreaterThan(50);
    for (const { vowel } of pairs) {
      expect(vowel.afterCondition).toContain("e");
      expect(vowel.afterPosition).toContain("e");
    }
    // Unchanged weights give e at least 100/(100+140) probability wherever both
    // spellings survive. Initial-position exclusions and stress only increase it.
    const written = pairs.filter(({ vowel }) => vowel.selected === "e");
    expect(written.length / pairs.length).toBeGreaterThan(0.35);
    for (const boundary of ["same-rime", "cross-syllable"]) {
      expect(written.filter((pair) => pair.boundary === boundary).length).toBeGreaterThan(10);
    }
  });
});
