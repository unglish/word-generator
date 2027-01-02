import { expect, it } from "vitest";
import { syllabify } from "../corpus/roots.js";
import { collectSuffixes, fitSuffixes, scoreSuffixes, suffixOf, type SuffixObservation } from "../corpus/suffix-reference.js";
import { unsplitRoot } from "./corpus-fixtures.js";

it.each([
  ["sing", "sing", undefined], ["sing", "resing", undefined], ["sing", "singing", "ing"], ["sing", "sings", "s"],
  ["carry", "uncarried", "ed"], ["carry", "carries", "s"], ["do", "redoes", "s"],
  ["kind", "kindness", "ness"], ["home", "homeless", "less"], ["industry", "industrial", "al"], ["adverb", "adverbial", "ial"],
])("finds the suffix that turns %s into %s", (stem, surface, suffix) => {
  expect(suffixOf(stem, surface)).toBe(suffix);
});

it("counts one vote per word form, and keeps a root's forms in one fold", () => {
  const rows = collectSuffixes(syllabify([unsplitRoot("stir", "S T ER1", "restir", "stirring", "stirred", "stirs", "stirrer")]));
  expect(rows.map(({ suffix }) => suffix)).toEqual(["ing", "ed", "s", "er"]);
  expect(new Set(rows.map(({ fold }) => fold)).size).toBe(1);
  expect(rows[0].contexts).toEqual(["length 1", "stress 1 M", "final M ɚ", "rime M ɚ", "syllable M s t ɚ"]);
});

it("keeps primary, secondary and weak final stress apart, and counts a long root's syllable by length only", () => {
  const roots = syllabify(["EY1", "EY2", "EY0"].map(vowel => unsplitRoot("rotate", `R OW1 T ${vowel} T`, "rotates")));
  expect(collectSuffixes(roots).map(({ contexts }) => contexts.slice(-2))).toEqual([
    ["rime 2 P eɪ t", "syllable 2 P eɪ t"], ["rime 2 S eɪ t", "syllable 2 S eɪ t"], ["rime 2 U eɪ t", "syllable 2 U eɪ t"],
  ]);
});

const observe = (suffix: string, count: number, ...contexts: string[]): SuffixObservation[] =>
  Array.from({ length: count }, (_, i) => ({ suffix, fold: i % 5, contexts }));
const FREQUENCIES = { s: 100, ed: 50, ness: 19 };

it("leaves out rare suffixes and contexts, and names the endings that never take -ed or -ing", () => {
  const model = fitSuffixes([
    ...observe("s", 20, "rime U ɪ v"), ...observe("s", 2, "rime P æ t"), ...observe("ed", 1, "rime P æ t"),
    ...observe("ed", 2, "final P n"), ...observe("s", 19, "syllable M k æ t"), ...observe("ness", 30, "rime P æ t"),
  ], FREQUENCIES);
  expect(model.totals).toEqual({ ed: 3, s: 41 });
  expect(model.contexts).toEqual({ "rime P æ t": { ed: 1, s: 2 }, "rime U ɪ v": { s: 20 } });
  expect(model.never).toEqual({ "rime U ɪ v": ["ed", "ing"] });
});

it("scores each fold from the other four", () => {
  const { overall, fitted } = scoreSuffixes([...observe("s", 50, "rime A"), ...observe("ed", 50, "rime B")], FREQUENCIES);
  expect(overall).toBeCloseTo(1);
  expect(fitted).toBeLessThan(0.5);
});
