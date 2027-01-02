/** Whether one pair spells two sounds, smoothed from the letter and the next sound down to the chain's own chance. */
import { describe, expect, it } from "vitest";
import { englishConfig } from "../../index.js";
import { joinBefore } from "./fitted-pair-join-data.js";
import { createJoinOdds } from "./join-odds.js";

/** Witten and Bell's smoothing of two outcomes over `lower`. */
const smooth = (joined: number, split: number, lower: number) => {
  const outcomes = Number(joined > 0) + Number(split > 0);
  return (joined + outcomes * lower) / (joined + split + outcomes);
};
const consonant = (sound: string) => ({ sound, vowel: false });
const vowel = (sound: string) => ({ sound, vowel: true });
const oddsFrom = (windows: Readonly<Record<string, Readonly<Record<string, readonly number[]>>>>) =>
  createJoinOdds({ ...englishConfig.spelling.fittedSpellings.joins, windows });

/** The chain's own chance of one pair. */
const own = 0.2;

describe("the odds of one pair for two sounds", () => {
  const odds = oddsFrom({
    "k s": { "e $": [3, 1], "e C t": [4, 0], "e C p": [0, 2], "o C t": [1, 1], "i V ə": [2, 2], "n $": [1, 0], "n C t": [0, 3] },
    "ə l": { "b $": [1, 3] },
  });
  // After a vowel letter and before a consonant: 5 joined and 3 split. After e: 4 and 2. After e and before /t/: 4 and 0.
  const vowelLetter = smooth(5, 3, own);
  it.each([
    ["a known letter and next sound", "e", consonant("t"), smooth(4, 0, smooth(4, 2, vowelLetter))],
    ["the same letter before another sound", "e", consonant("p"), smooth(0, 2, smooth(4, 2, vowelLetter))],
    ["another vowel letter", "o", consonant("t"), smooth(1, 1, smooth(1, 1, vowelLetter))],
    ["the root's end", "e", undefined, smooth(3, 1, smooth(3, 1, own))],
    ["an unseen next sound", "e", consonant("k"), smooth(4, 2, vowelLetter)],
    ["an unseen vowel letter before a consonant", "a", consonant("t"), vowelLetter],
    ["an unseen vowel letter before a vowel", "y", vowel("ə"), smooth(2, 2, own)],
    ["an unseen kind of letter", "r", consonant("t"), own],
    ["an unseen kind of letter at the end", "r", undefined, own],
    ["the root's start", "^", vowel("ə"), own],
    // What ends a root says nothing about the inside of one.
    ["n at the end", "n", undefined, smooth(1, 0, smooth(1, 0, own))],
    ["n before a known sound", "n", consonant("t"), smooth(0, 3, smooth(0, 3, smooth(0, 3, own)))],
    ["n before an unseen consonant", "n", consonant("p"), smooth(0, 3, smooth(0, 3, own))],
    ["n before a vowel", "n", vowel("ɪ"), own],
  ])("smooth the counts for %s", (_, letter, after, chance) => {
    expect(odds.get("k s")?.(letter, after, own)).toBeCloseTo(chance, 12);
  });

  it("keep each two sounds apart, and say nothing of two that no pair spells", () => {
    expect(odds.get("ə l")?.("b", undefined, own)).toBeCloseTo(smooth(1, 3, smooth(1, 3, own)), 12);
    expect(odds.get("k t")).toBeUndefined();
  });

  it.each<[string, Readonly<Record<string, readonly number[]>>, boolean]>([
    ["one join among many splits", { "r $": [0, 17], "r C d": [1, 3] }, true],
    ["two joins", { "r $": [1, 17], "r C d": [1, 3] }, false],
    ["too few splits to tell", { "r $": [0, 16], "r C d": [1, 3] }, false],
    ["nothing", {}, false],
  ])("rule one pair out, or not, after a letter that shows %s", (_, seen, ruledOut) => {
    const chance = oddsFrom({ "ə l": { "b $": [30, 1], "b C d": [9, 1], ...seen } }).get("ə l")?.("r", consonant("d"), own);
    expect(chance === 0).toBe(ruledOut);
  });

  it("class the last letter as a vowel letter, n, another letter or the root's start", () => {
    expect([..."aeiouynrw^"].map(joinBefore).join("")).toBe("VVVVVVNCC^");
  });
});
