/**
 * The pair trigram's letter levels (#604 W4) are summed from the two fitted
 * tables when the writer is built, not stored.
 */
import { describe, expect, it } from "vitest";
import { englishConfig } from "../../index.js";
import { FITTED_PAIR_BIGRAM_TABLE_VERSION, ROOT_EDGE } from "./fitted-pair-bigram-data.js";
import { deriveLetterLevels, type LetterLevel } from "./fitted-pair-letter-levels.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION } from "./fitted-pair-trigram-data.js";

/** The total count of a level, or of flat `[pair, count, …]` lists. */
const levelTotal = (level: LetterLevel) => [...level.values()].flatMap((counts) => [...counts.values()]).reduce((a, b) => a + b, 0);
const flatTotal = (follows: readonly (readonly number[])[]) => follows.flat().filter((_, k) => k % 2).reduce((a, b) => a + b, 0);

describe("pair trigram letter levels (#604 W4)", () => {
  it("sums what follows the letters written from the two tables, with `^` for the root's start", () => {
    // Three roots: b o x, s o ck s, o x, as `fitPairBigramTable` and `fitPairTrigramTable` count them.
    const { source } = englishConfig.spelling.fittedSpellings.bigrams;
    const pairs = ["", "o ɑ", "s s", "x k s", "b b", "ck k"];
    const table = {
      version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, pairs,
      follows: [[1, 1, 2, 1, 4, 1], [3, 2, 5, 1], [0, 1, 1, 1], [0, 2], [1, 1], [2, 1]],
    };
    const trigrams = {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: 6,
      // (edge, o) (edge, s) (edge, b) (o, x) (o, ck) (s, o) (b, o) (ck, s)
      histories: [0, 1, 0, 2, 0, 4, 1, 3, 1, 5, 2, 1, 4, 1, 5, 2],
      follows: [[3, 1], [1, 1], [1, 1], [0, 2], [2, 1], [5, 1], [3, 1], [0, 1]],
    };
    const { letterAndPair, lastTwoLetters, lastLetter } = deriveLetterLevels(table, trigrams, (pair) => pairs[pair].split(" ")[0]);
    const named = (level: LetterLevel, key: (history: string) => string = (history) => history) =>
      Object.fromEntries([...level].map(([history, counts]) =>
        [key(history), Object.fromEntries([...counts].map(([pair, count]) => [pairs[pair], count]))]));

    // The letter before a pair, then the pair; a root's first pair has `^` before it.
    expect(named(letterAndPair, (history) => {
      const [letter, pair] = history.split(" ");
      return `${letter} | ${pairs[Number(pair)]}`;
    })).toEqual({
      "^ | b b": { "o ɑ": 1 },
      "^ | s s": { "o ɑ": 1 },
      "^ | o ɑ": { "x k s": 1 },
      "b | o ɑ": { "x k s": 1 },
      "s | o ɑ": { "ck k": 1 },
      "o | x k s": { "": 2 },
      "o | ck k": { "s s": 1 },
      "k | s s": { "": 1 },
    });
    expect(named(lastTwoLetters)).toEqual({
      "^": { "o ɑ": 1, "s s": 1, "b b": 1 },
      "^b": { "o ɑ": 1 }, "^s": { "o ɑ": 1 }, "^o": { "x k s": 1 },
      "bo": { "x k s": 1 }, "so": { "ck k": 1 }, "ox": { "": 2 }, "ck": { "s s": 1 }, "ks": { "": 1 },
    });
    expect(named(lastLetter)).toEqual({
      "^": { "o ɑ": 1, "s s": 1, "b b": 1 },
      "b": { "o ɑ": 1 }, "s": { "o ɑ": 1, "": 1 }, "o": { "x k s": 2, "ck k": 1 }, "x": { "": 2 }, "k": { "s s": 1 },
    });
    // Each of the nine pairs and each of the three root ends is counted once at each of the last two levels.
    for (const level of [lastTwoLetters, lastLetter]) expect(levelTotal(level)).toBe(9 + 3);
  });

  it("counts every step of the bundled tables once at each level", () => {
    const { bigrams: table, trigrams } = englishConfig.spelling.fittedSpellings;
    const { letterAndPair, lastTwoLetters, lastLetter } = deriveLetterLevels(table, trigrams, (pair) => table.pairs[pair].split(" ")[0]);
    // Every step after a root's second pair is a two-pair count; a root's first pair is the bigram's count after the edge.
    const twoPairSteps = flatTotal(trigrams.follows);
    expect(levelTotal(letterAndPair)).toBe(twoPairSteps);
    expect(levelTotal(lastTwoLetters)).toBe(twoPairSteps + flatTotal([table.follows[ROOT_EDGE]]));
    expect(levelTotal(lastLetter)).toBe(levelTotal(lastTwoLetters));
    // The bigram counts a step from one pair to the next wherever the fit kept both. The two-pair level counts it
    // too unless the pair before them is one the fit dropped (#486), so it never counts a step more often.
    const steps = (rows: readonly (readonly number[])[], last: (row: number) => number) => {
      const counts = new Map<string, number>();
      rows.forEach((flat, row) => {
        for (let k = 0; k < flat.length; k += 2) {
          const step = `${last(row)} ${flat[k]}`;
          counts.set(step, (counts.get(step) ?? 0) + flat[k + 1]);
        }
      });
      return counts;
    };
    const bigramSteps = steps(table.follows, (row) => row);
    const counted = [...steps(trigrams.follows, (row) => trigrams.histories[2 * row + 1])];
    expect(counted.filter(([step, count]) => count > (bigramSteps.get(step) ?? 0))).toEqual([]);
  });

  it("counts a step to every bundled pair, so none is kept that the writer cannot draw (#486)", () => {
    const { pairs, follows } = englishConfig.spelling.fittedSpellings.bigrams;
    const reached = new Set(follows.flatMap((flat) => flat.filter((_, k) => k % 2 === 0)));
    expect(pairs.filter((key, pair) => pair !== ROOT_EDGE && !reached.has(pair))).toEqual([]);
  });
});
