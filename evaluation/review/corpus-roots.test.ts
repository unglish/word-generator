import { expect, it } from "vitest";
import { englishConfig } from "../../src/config/english.js";
import { CONSONANTS, VOWELS } from "../corpus/cmu.js";
import { fitEngineTables } from "../corpus/engine-fit.js";
import { readPhone, soundKey, syllabify, type CorpusRoot } from "../corpus/roots.js";
import { corpusRoots } from "./corpus-fixtures.js";

const shape = ({ syllables }: CorpusRoot) =>
  syllables.map(({ onset, nucleus, coda, stress }) => `${soundKey(onset)}|${nucleus.sound}${stress}|${soundKey(coda)}`);

it("reads every CMU phone as a sound the generator has", () => {
  const known = new Set(englishConfig.phonology.phonemes.map(({ sound }) => sound));
  const tokens = [...CONSONANTS, ...[...VOWELS].flatMap(base => [0, 1, 2].map(stress => base + stress))];
  expect(tokens.filter(token => !known.has(readPhone(token).sound))).toEqual([]);
  expect(["AH0", "AH1", "AH2", "ER0", "ER1", "OW1"].map(token => readPhone(token).sound)).toEqual(["ə", "ʌ", "ʌ", "ɚ", "ɚ", "əʊ"]);
  expect(readPhone("AE2")).toEqual({ kind: "vowel", token: "AE2", sound: "æ", stress: 2 });
  expect(() => readPhone("AH3")).toThrow("Unsupported CMU phone: AH3");
});

it("starts a syllable with the longest cluster that starts three roots", () => {
  const starts = { ray: "R EY1", row: "R OW1", rye: "R AY1", tray: "T R EY1", try: "T R AY1" };
  const split = (tokens: string) => shape(corpusRoots({ ...starts, word: tokens })[5]);
  // Two roots start with /t r/, so only the /r/ starts a syllable.
  expect(split("AH0 S T R IH1")).toEqual(["|ə0|s t", "r|ɪ1|"]);
  expect(split("AH0 B IH1")).toEqual(["|ə0|b", "|ɪ1|"]);
  expect(shape(corpusRoots({ ...starts, tree: "T R IY1", word: "AH0 S T R IH1" })[6])).toEqual(["|ə0|s", "t r|ɪ1|"]);
});

it("keeps neighbouring vowels apart and the word's own edges whole", () => {
  const [root] = corpusRoots({ word: "S P L IY1 AH0 NG IY2 K S T" });
  expect(shape(root)).toEqual(["s p l|i:1|", "|ə0|ŋ", "|i:2|k s t"]);
});

it("refuses a root without a vowel", () => {
  expect(() => syllabify([{ spelling: "hm", surfaces: ["hm"], phones: [readPhone("HH"), readPhone("M")] }])).toThrow("No vowel in HH M.");
});

it("counts sounds by position, stress and neighbour, one vote per root", () => {
  const tables = fitEngineTables(corpusRoots({
    bat: "B AE1 T", bad: "B AE1 D", a: "AH0", baby: "B EY1 B IY0", banana: "B AH0 N AE1 N AH0", idea: "AY0 D IY1 AH0",
    nab: "N AE1 B", no: "N OW1", new: "N UW1", bow: "B OW1", day: "D EY1", do: "D UW1", dye: "D AY1",
  }), "digest");
  // The weak "a" is left out of the one-syllable tables.
  expect(tables.source).toEqual({ mappedRootsDigest: "digest", policy: "audited-min3", weighting: "distinct", roots: 13, monoExcludedUnstressed: 1 });
  expect(tables.onsetByPos.mono).toEqual([{ outcome: "b", weight: 3 }, { outcome: "d", weight: 3 }, { outcome: "n", weight: 3 }]);
  expect(tables.rimeByPosStress["final:U"]).toEqual([{ outcome: "ə", weight: 2 }, { outcome: "i:", weight: 1 }]);
  expect(tables.finalRimesByLength).toEqual({ "2": { P: {}, S: {}, U: { "i:": 1 } }, "3": { P: {}, S: {}, U: { "ə": 2 } }, "4+": { P: {}, S: {}, U: {} } });
  expect(tables.rootEndings).toEqual({ "3|PU|0|1|0": { "æ//n/ə/": 1 }, "3|PU|0|0|0": { "i:///ə/": 1 } });
  expect(tables.vowelPairs).toEqual({ "i:": { "ə": 1 } });
  expect(tables.onsetVowels?.n).toEqual({ vowels: { "æ": 2, u: 1, "ə": 1, "əʊ": 1 }, places: { "mono:P": 3, "final:U": 1, "medial:P": 1 } });
  expect(tables.onsetByPrev["final|eɪ"]).toEqual([{ outcome: "b", weight: 1 }]);
  expect(tables.nucleusByOnsetClassStress["init:U|edge"]).toEqual([{ outcome: "aɪ", weight: 1 }]);
});
