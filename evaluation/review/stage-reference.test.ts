import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { jsonDigest } from "../corpus/identity.js";

const root = resolve(import.meta.dirname, "../..");
const readJson = (file: string) => JSON.parse(readFileSync(resolve(root, file), "utf8"));
const pins: Record<string, string> = readJson("evaluation/corpus/stage-reference-pins.json");

it("pins the builder, its coda, length and transition inputs, and both generated stage references", () => {
  expect(Object.keys(pins)).toEqual([
    "evaluation/corpus/stage-reference.py",
    "evaluation/corpus/root-coda-exclusions.json",
    "data/cmu/ordinary/lengths.json",
    "evaluation/corpus/stage-transitions.json",
    "evaluation/corpus/stage-references.json",
    "src/config/data/american/lexicon-reference.ts",
  ]);
  for (const [file, sha256] of Object.entries(pins)) {
    expect(createHash("sha256").update(readFileSync(resolve(root, file))).digest("hex"), file).toBe(sha256);
  }
  const transitions = readJson("evaluation/corpus/stage-transitions.json");
  expect(jsonDigest(transitions.counts)).toBe(transitions.countsDigest);
  expect(Object.keys(transitions.counts)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
});

it("counts the same ordinary words in lengths.json as in the spelling list and the phoneme counts", () => {
  const spellings = readFileSync(resolve(root, "data/cmu/ordinary/spellings.txt"), "utf8").trim().split("\n");
  const lengths: Record<"letters" | "sounds" | "syllables", Record<string, number>> = readJson("data/cmu/ordinary/lengths.json");
  const phonemes: Record<string, number> = readJson("data/cmu/ordinary/phonemes.json");
  const ipa: Record<string, string> = readJson("data/cmu/phoneme-normalization.json").arpabetToIpa;
  const words = (counts: Record<string, number>) => Object.values(counts).reduce((sum, count) => sum + count, 0);
  const total = (counts: Record<string, number>) => Object.entries(counts).reduce((sum, [length, count]) => sum + Number(length) * count, 0);
  // Every ARPAbet vowel starts with a vowel letter, and no consonant does.
  const vowels = Object.keys(ipa).filter(token => /^[AEIOU]/.test(token)).map(token => ipa[token]);

  for (const counts of Object.values(lengths)) expect(words(counts)).toBe(spellings.length);
  expect(total(lengths.letters)).toBe(spellings.join("").length);
  expect(total(lengths.sounds)).toBe(words(phonemes));
  expect(total(lengths.syllables)).toBe(vowels.reduce((sum, vowel) => sum + phonemes[vowel], 0));
});
