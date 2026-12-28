import { expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import type { Syllable, Word } from "../types.js";

const { stressedRootOpening, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });
const opened = (word: Word) => word.trace!.repairs.some(repair => repair.rule === "readStressedOpening");
// Openings are rare, so each search starts a little before an example.
const findOpening = (
  property: string,
  situation: (word: Word) => boolean,
  firstSeed: number,
) => findExample(word => opened(word) && situation(word), { property, firstSeed, limit: 20000 });
const closedFirst = (word: Word) => word.syllables[0].coda.length > 0;

it.each<[string, number, (word: Word) => boolean]>([
  ["an open first syllable", 918013200, (word) => !closedFirst(word) && !word.syllables[1].stress],
  ["a secondary second syllable", 918000000, (word) => word.syllables[1].stress === "ˌ"],
  ["a closed first syllable", 918011200, closedFirst],
])("replays only the winning opening after %s", (property, firstSeed, situation) => {
  const { seed, word: after } = findOpening(`an opening after ${property}`, situation, firstSeed);
  const before = control.generateWord({ seed, trace: true });
  expect(before.pronunciation).toMatch(/^ˈɪ/);
  expect(after.pronunciation).toBe(before.pronunciation.replace(/^ˈɪ/, "ˈɛ"));
  expect(after.written).toEqual(before.written);
  expect(after.trace!.selection).toEqual(before.trace!.selection);
  expect(after.trace!.graphemeSelections[0].phoneme).toBe("ɛ");
  expect(after.trace!.repairs).toContainEqual(expect.objectContaining({
    rule: "readStressedOpening", before: "ɪ", after: "ɛ",
  }));
  const plain = { ...after };
  delete plain.trace;
  expect(plain).toEqual(generateWord({ seed }));
});

const ikOpening = ([first, second]: readonly Syllable[]) => {
  return !first.onset.length && first.nucleus.length === 1
    && first.nucleus[0].sound === "ɪ" && (first.coda[0] ?? second?.onset[0])?.sound === "k";
};
const bareIk = (word: Word) => word.trace!.morphology?.template === "bare" && ikOpening(word.syllables);
const bareIkE = (word: Word) => bareIk(word) && word.written.clean.startsWith("e");
const primaryFirst = (word: Word) => word.syllables[0].stress === "ˈ";
const twoSyllables = (word: Word) => word.syllables.length === 2;

const affixed = (template: string) => (word: Word) => {
  const root = word.lexical!.root;
  return word.trace!.morphology?.template === template && root.length === 2 && root[0].stress === "ˈ" && ikOpening(root)
    && word.trace!.baseSpelling!.surface.startsWith("e");
};

it.each<[string, number, (word: Word) => boolean]>([
  ["an unstressed first syllable", 918464300, (word) => bareIkE(word) && twoSyllables(word) && !word.syllables[0].stress],
  ["a written i", 918477200, (word) => bareIk(word) && twoSyllables(word) && primaryFirst(word) && word.written.clean.startsWith("i")],
  ["a longer root", 918460000, (word) => bareIkE(word) && word.syllables.length > 2 && primaryFirst(word)],
  ["a prefix", 918064600, affixed("prefixed")],
  ["a root with a suffix", 918001400, affixed("suffixed")],
  ["ecc, which the new vowel would respell", 918003200, (word) =>
    bareIk(word) && twoSyllables(word) && primaryFirst(word) && word.written.clean.startsWith("ecc")],
])("keeps the complete trace after %s", (property, firstSeed, situation) => {
  const { seed, word } = findExample(situation, {
    generator: control, property: `a declined opening after ${property}`, firstSeed, limit: 20000,
  });
  expect(generateWord({ seed, trace: true })).toEqual(word);
});

it("rejects an inventory mismatch", () => {
  expect(() => createGenerator({ ...englishConfig, pronunciation: {
    ...pronunciation, stressedRootOpening: { ...stressedRootOpening!, target: "k" },
  } })).toThrow(/stressedRootOpening.target/);
});

it("keeps the original vowel when the target is banned before the coda", () => {
  const constraints = englishConfig.phonology.codaConstraints;
  const generator = createGenerator({
    ...englishConfig,
    phonology: {
      ...englishConfig.phonology,
      codaConstraints: {
        ...constraints,
        bannedNucleusCodaCombinations: [
          ...constraints?.bannedNucleusCodaCombinations ?? [],
          { nucleus: ["ɛ"], coda: ["k"] },
        ],
      },
    },
  });
  const { seed } = findOpening("an opening before a coda k", closedFirst, 918011200);
  const word = generator.generateWord({ seed, trace: true });
  const kept = control.generateWord({ seed, trace: true });
  expect(word.written.clean).toBe(kept.written.clean);
  expect(word.pronunciation).toBe(kept.pronunciation);
});

it("preserves spelling and selection across a seeded sample", () => {
  const changes: number[] = [];
  const seeds = Array.from({ length: 1000 }, (_, index) => 928000000 + index);
  // Include a known opening (ecurst) even when no root in the sweep qualifies.
  for (const seed of [...seeds, 928002662]) {
    const before = control.generateWord({ seed, trace: true });
    const after = generateWord({ seed, trace: true });
    expect(after.written).toEqual(before.written);
    expect(after.trace!.selection).toEqual(before.trace!.selection);
    if (after.pronunciation !== before.pronunciation) {
      expect(after.pronunciation).toBe(before.pronunciation.replace(/^ˈɪ/, "ˈɛ"));
      changes.push(seed);
    }
  }
  expect(changes).not.toHaveLength(0);
});
