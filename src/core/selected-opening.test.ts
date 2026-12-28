import { expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { findExample, type WordSource } from "../test-support/find-example.js";
import type { Word } from "../types.js";

const { stressedRootOpening, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });
const opened = (word: Word) => word.trace!.repairs.some(repair => repair.rule === "readStressedOpening");
const findOpening = (
  property: string,
  situation: (word: Word) => boolean,
  generator: WordSource = { generateWord },
  firstSeed = 918000000,
) => findExample(word => opened(word) && situation(word), { property, firstSeed, limit: 20000, generator });
const closedFirst = (word: Word) => word.syllables[0].coda.length > 0;

const openingCases: readonly [
  string,
  { baseline: WordSource; reading: WordSource; firstSeed?: number },
  (word: Word) => boolean,
][] = [
  // #536 eliminated `echie`/`echist` in 918000000..918039999; open-first PU openings (~1 in 30k on ST4) hit `echance` at 918057863.
  ["an open first syllable", { baseline: control, reading: { generateWord }, firstSeed: 918050000 }, (word: Word) => !closedFirst(word) && !word.syllables[1].stress],
  ["a secondary second syllable", { baseline: control, reading: { generateWord } }, (word: Word) => word.syllables[1].stress === "ˌ"],
  ["a closed first syllable", { baseline: control, reading: { generateWord } }, closedFirst],
];

it.each(openingCases)("replays only the winning opening after %s", (property, { baseline, reading, firstSeed }, situation) => {
  const { seed, word: after } = findOpening(`an opening after ${property}`, situation, reading, firstSeed);
  const before = baseline.generateWord({ seed, trace: true });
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
  expect(plain).toEqual(reading.generateWord({ seed }));
});

it.each([
  918009485, // the reading would respell ecache as echash
  918001583, // prefixed
  918002908, // suffixed
])("keeps the complete trace at %i", seed => {
  expect(generateWord({ seed, trace: true })).toEqual(control.generateWord({ seed, trace: true }));
});

const ikOpening = (word: Word) => {
  const [first, second] = word.syllables;
  return !first.onset.length && first.nucleus.length === 1
    && first.nucleus[0].sound === "ɪ" && (first.coda[0] ?? second?.onset[0])?.sound === "k";
};
const bareIk = (word: Word) => word.trace!.morphology?.template === "bare" && ikOpening(word);
const bareIkE = (word: Word) => bareIk(word) && word.written.clean.startsWith("e");
const primaryFirst = (word: Word) => word.syllables[0].stress === "ˈ";
const twoSyllables = (word: Word) => word.syllables.length === 2;

const english: readonly [WordSource, WordSource] = [control, { generateWord }];

it.each([
  ["an unstressed first syllable", english, (word: Word) => bareIkE(word) && twoSyllables(word)
    && !word.syllables[0].stress],
  ["a written i", english, (word: Word) => bareIk(word) && twoSyllables(word) && primaryFirst(word)
    && word.written.clean.startsWith("i")],
  ["a longer root", english, (word: Word) => bareIkE(word) && word.syllables.length > 2 && primaryFirst(word)],
] as const)("keeps the complete trace after %s", (property, [baseline, generator], situation) => {
  const { seed, word } = findExample(situation, {
    generator: baseline, property: `a declined opening after ${property}`, firstSeed: 918460000, limit: 20000,
  });
  expect(generator.generateWord({ seed, trace: true })).toEqual(word);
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
  const { seed } = findOpening("an opening before a coda k", closedFirst);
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
