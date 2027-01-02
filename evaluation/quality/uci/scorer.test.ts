import { expect, it } from "vitest";
import { englishConfig } from "../../../src/index.js";
import { readSounds } from "../../../src/test-support/sounds.js";
import { loadReference, projectSurface } from "./reference.js";
import { fitScorer, foldFor, matchedPercentile, RARE_PAIR_MAX_ROWS, TRIGRAM_SMOOTHING } from "./scorer.js";

const unspelled = (rows: readonly string[][]) => fitScorer(rows, rows.map((_, i) => `w${i}`));
/** Nine words, each twice, so that every word has a homophone in its own fold. */
const ROWS = ["A B", "A C", "B A", "B C", "C A", "C B", "A A", "B B", "C C"].flatMap(phones => [phones.split(" "), phones.split(" ")]);

it("scores a word by the votes of the other folds, and ranks it among the words of its own fold and length", () => {
  const scorer = unspelled(ROWS), word = ["A", "B"];
  const training = ROWS.filter(row => foldFor(row) !== foldFor(word)), peers = ROWS.filter(row => foldFor(row) === foldFor(word));
  const share = (has: (row: string[]) => boolean) => training.filter(has).length / training.length;
  const first = share(row => row[0] === "A"), second = share(row => row[1] === "B"), both = share(row => row.join(" ") === "A B");
  const score = scorer.score(word);
  expect(score).toMatchObject({ length: 2, fold: foldFor(word), peers: peers.length });
  expect(peers.length).toBeLessThan(ROWS.length);
  expect([score.unigram.raw, score.bigram.raw]).toEqual([1 + first + second, 1 + both]);
  // Its homophone has the same score, so the word is never its own only peer.
  expect(both).toBe(0);
  expect(scorer.explain(word).bigram).toEqual([{ position: 0, symbols: word, count: 0, reaching: training.length }]);
  expect(scorer.referenceBigrams(word)).toEqual([{ position: 0, symbols: word, count: 2, reaching: ROWS.length }]);
});

it("ranks ties in the middle, and leaves a word without peers unranked", () => {
  expect([0, 1, 2, 3, 4].map(raw => matchedPercentile([1, 2, 2, 3], raw))).toEqual([0, 12.5, 50, 87.5, 100]);
  expect(unspelled(ROWS).score(["A", "B", "C", "A"])).toMatchObject({ peers: 0, unigram: { percentile: null }, trigram: { percentile: null } });
});

it("counts a trigram wherever it occurs, and smooths the ones it never saw", () => {
  const scorer = unspelled(ROWS), word = ["A", "B"];
  expect(scorer.vocabulary).toBe(4);
  const training = ROWS.filter(row => foldFor(row) !== foldFor(word));
  const startsWithA = training.filter(row => row[0] === "A").length;
  const log = (count: number, context: number) => Math.log((count + TRIGRAM_SMOOTHING) / (context + TRIGRAM_SMOOTHING * 4));
  expect(scorer.score(word).trigram.raw).toBeCloseTo((log(startsWithA, training.length) + log(0, startsWithA) + log(0, 0)) / 3, 12);
});

it("counts each reference word once per pair and treats the rare-pair threshold as inclusive", () => {
  const rare = Array.from({ length: RARE_PAIR_MAX_ROWS }, () => ["Q", "Q", "Q", "U"]);
  // Removing its own vote leaves a common word with five others, above the threshold.
  const common = Array.from({ length: RARE_PAIR_MAX_ROWS + 2 }, () => ["K", "U"]);
  const scorer = unspelled([...rare, ...common]);
  expect(scorer.rarePairs(["Q", "Q", "K", "U", "Z", "Z"])).toEqual([
    { symbols: ["Q", "Q"], referenceRows: 4 }, { symbols: ["Q", "K"], referenceRows: 0 },
    { symbols: ["U", "Z"], referenceRows: 0 }, { symbols: ["Z", "Z"], referenceRows: 0 },
  ]);
  expect(scorer.rarePairs(["K", "U"])).toEqual([]);
  // With its own vote removed, a reference word with Q-Q sees three others.
  expect(scorer.referenceRarePairs).toBe(4);
  expect([["K", "U"], ["K U"]].map(scorer.isPronunciation)).toEqual([true, false]);
  expect(["W3", "w10"].map(scorer.isSpelling)).toEqual([true, false]);
});

it("marks a mixed mapped and unmapped word entirely ineligible", () => {
  const [spot, rut] = readSounds(englishConfig, "pət.rʌt");
  const puffed = { ...spot, onset: spot.onset.map(phoneme => ({ ...phoneme, sound: "pʰ" })) };
  const syllables = [puffed, { ...rut, coda: rut.coda.map(phoneme => ({ ...phoneme, sound: "ʔ" })) }];
  expect(projectSurface({ syllables: [puffed] })).toEqual({ kind: "projected", phones: ["P", "AH", "T"] });
  expect(projectSurface({ syllables })).toEqual({ kind: "ineligible", unmapped: ["ʔ"] });
  expect(projectSurface({ syllables: [] })).toEqual({ kind: "ineligible", unmapped: [] });
});

it("reproduces frozen reference and generated examples with the shipped CMU surface reference", async () => {
  const { rows, spellings, descriptorSha256 } = await loadReference();
  const scorer = fitScorer(rows, spellings);
  expect(descriptorSha256).toBe("2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597");
  expect(scorer.score(["AH"])).toMatchObject({
    length: 1, fold: 0, peers: 3, unigram: { raw: 1.0476917207172836, percentile: 200 / 3 }, bigram: { raw: 1, percentile: 50 },
  });
  expect(scorer.score("ER B D AH V".split(" "))).toMatchObject({
    length: 5, fold: 4, peers: 1376,
    unigram: { raw: 1.1833219533747135, percentile: 10.901162790697674 }, bigram: { raw: 1.010931408825691, percentile: 18.968023255813954 },
  });
  expect(scorer.score("HH AH G W IH P AH T R IH L T IH R AH S IY".split(" "))).toMatchObject({
    length: 17, fold: 0, peers: 0, unigram: { raw: 2.283381411918555, percentile: null }, bigram: { raw: 1.0552477422954913, percentile: null },
  });
});
