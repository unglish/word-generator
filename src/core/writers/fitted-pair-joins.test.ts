/**
 * The join odds the pair trigram reads where two sounds can be spelled with
 * one pair (#604 W5): Witten-Bell over the last letter with the sound after,
 * the letter with what follows and the letter's class with what follows,
 * above the chain's own chance.
 */
import { describe, expect, it } from "vitest";
import { loadFittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import {
  FITTED_PAIR_JOIN_TABLE_VERSION, joinBefore, joinContext, loadFittedPairJoinTable, type FittedPairJoinTable,
} from "./fitted-pair-join-data.js";
import { createJoinOdds } from "./fitted-pair-joins.js";

/** Witten-Bell on two outcomes over `lower`, from the joined and split counts by hand. */
const wb = (joined: number, split: number, lower: number) => {
  const types = (joined > 0 ? 1 : 0) + (split > 0 ? 1 : 0);
  return (joined + types * lower) / (joined + split + types);
};
const consonant = (sound: string) => ({ sound, vowel: false });
const vowel = (sound: string) => ({ sound, vowel: true });

describe("pair join odds (#604 W5)", () => {
  const source = loadFittedPairBigramTable().source;
  const table: FittedPairJoinTable = {
    version: FITTED_PAIR_JOIN_TABLE_VERSION, source,
    windows: {
      "k s": { "e $": [3, 1], "e C t": [4, 0], "e C p": [0, 2], "o C t": [1, 1], "i V ə": [2, 2], "n $": [1, 0], "n C t": [0, 3] },
      "ə l": { "b $": [1, 3] },
    },
  };
  const odds = createJoinOdds(table);
  /** The chain's own chance of one pair at the draw. */
  const own = 0.2;
  const chance = (letter: string, after?: { sound: string; vowel: boolean }) => odds.at("k", "s", after)!(letter, own);

  it("smooths each level over the one below, down to the chain's own chance", () => {
    // Before a consonant after a vowel letter: 5 joined, 3 split. After e: 4 and 2. After e before /t/: 4 and 0.
    const vowelLetter = wb(5, 3, own);
    expect(chance("e", consonant("t"))).toBeCloseTo(wb(4, 0, wb(4, 2, vowelLetter)), 12);
    expect(chance("e", consonant("p"))).toBeCloseTo(wb(0, 2, wb(4, 2, vowelLetter)), 12);
    expect(chance("o", consonant("t"))).toBeCloseTo(wb(1, 1, wb(1, 1, vowelLetter)), 12);
    // At the root's end nothing comes after: the letter's level is the top one.
    expect(chance("e")).toBeCloseTo(wb(3, 1, wb(3, 1, own)), 12);
    expect(odds.at("ə", "l", undefined)!("b", own)).toBeCloseTo(wb(1, 3, wb(1, 3, own)), 12);
  });

  it("backs an unseen sound after off to the letter, and an unseen letter to its class", () => {
    const vowelLetter = wb(5, 3, own);
    expect(chance("e", consonant("k"))).toBeCloseTo(wb(4, 2, vowelLetter), 12);
    expect(chance("a", consonant("t"))).toBeCloseTo(vowelLetter, 12);
    expect(chance("y", vowel("ə"))).toBeCloseTo(wb(2, 2, own), 12);
  });

  it("keeps the chain's own chance where the table saw nothing", () => {
    // No vowel letter was seen before a vowel but i, no r anywhere, no root start.
    expect(chance("r", consonant("t"))).toBe(own);
    expect(chance("r")).toBe(own);
    expect(chance("^", vowel("ə"))).toBe(own);
    // Two sounds no pair spells have no odds.
    expect(odds.at("k", "t", undefined)).toBeUndefined();
  });

  it("rules one pair out after a letter seen often and joined at most once", () => {
    const seen = (r: Record<string, readonly number[]>) =>
      createJoinOdds({ ...table, windows: { "ə l": { "b $": [30, 1], "b C d": [9, 1], ...r } } }).at("ə", "l", consonant("d"))!;
    // One join among many splits, in the very context asked about, is no evidence.
    expect(seen({ "r $": [0, 17], "r C d": [1, 3] })("r", own)).toBe(0);
    // Two joins are evidence, and so is anything where the letter was seldom seen.
    expect(seen({ "r $": [1, 17], "r C d": [1, 3] })("r", own)).toBeGreaterThan(0);
    expect(seen({ "r $": [0, 16], "r C d": [1, 3] })("r", own)).toBeGreaterThan(0);
    expect(seen({})("r", own)).toBeGreaterThan(0);
  });

  it("never lends the root's end to the inside of a root", () => {
    // After n: joined at the end, split before a consonant, unseen before a vowel.
    expect(chance("n")).toBeCloseTo(wb(1, 0, wb(1, 0, own)), 12);
    expect(chance("n", consonant("t"))).toBeCloseTo(wb(0, 3, wb(0, 3, wb(0, 3, own))), 12);
    expect(chance("n", consonant("p"))).toBeCloseTo(wb(0, 3, wb(0, 3, own)), 12);
    expect(chance("n", vowel("ɪ"))).toBe(own);
  });

  it("classes the last letter as a vowel letter, n, another letter or the root's start", () => {
    expect([..."aeiouy"].map(joinBefore)).toEqual(["V", "V", "V", "V", "V", "V"]);
    expect(joinBefore("n")).toBe("N");
    expect(joinBefore("r")).toBe("C");
    expect(joinBefore("w")).toBe("C");
    expect(joinBefore("^")).toBe("^");
  });

  it("keys a context by the last letter, what follows and the sound after", () => {
    expect(joinContext("e", consonant("t"))).toBe("e C t");
    expect(joinContext("e", vowel("ɪ"))).toBe("e V ɪ");
    expect(joinContext("^", undefined)).toBe("^ $");
  });

  it("loads the bundled table fitted with the pair tables", () => {
    const bundled = loadFittedPairJoinTable(loadFittedPairBigramTable());
    expect(bundled.version).toBe(FITTED_PAIR_JOIN_TABLE_VERSION);
    expect(Object.keys(bundled.windows)).toContain("k s");
    expect(Object.keys(bundled.windows)).toContain("ə l");
    // A pair only one root holds gives no window: the aligner's `t` for /t w/ in `repertoire`.
    expect(Object.keys(bundled.windows)).not.toContain("t w");
    for (const contexts of Object.values(bundled.windows)) {
      for (const [context, counts] of Object.entries(contexts)) {
        expect(counts).toHaveLength(2);
        expect(context).toMatch(/^\S+ (\$|[VC] \S+)$/);
      }
    }
  });
});
