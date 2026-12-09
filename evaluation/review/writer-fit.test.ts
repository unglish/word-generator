import { describe, expect, it } from "vitest";
import type { AlignedPair, AlignedRoot, AlignedSound } from "../corpus/writer-alignment-corpus.js";
import {
  fitPairBigramTable, fitPairTrigramTable, fitWriterTable, hasNoVowelLetter, isLeftOutOfFit, isReadByLetterNames,
} from "../corpus/writer-fit.js";

/** `pairs` as `letters=sound`, one pair per space, with `+` joining the two sounds of a pair. */
function root(spelling: string, pairs: string): AlignedRoot {
  return {
    spelling, fold: 0,
    pairs: pairs.split(" ").map((text): AlignedPair => {
      const [letters, sounds] = text.split("=");
      return {
        letters,
        sounds: sounds.split("+").map((sound): AlignedSound =>
          ({ sound, token: "", syllable: 0, slot: "onset", stress: "primary", edge: "only" })),
      };
    }),
  };
}

describe("fitted writer table (#604 W4)", () => {
  const counts = fitWriterTable([
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
    root("tax", "t=t a=æ x=k+s"),
    root("kit", "k=k i=ɪ t=t"),
  ]);

  it("counts one-sound letter groups by sound, most frequent first", () => {
    expect(counts.sounds).toEqual({
      b: { b: 1 }, k: { ck: 1, k: 1 }, s: { s: 2 }, t: { t: 2 }, æ: { a: 1 }, ɑ: { o: 3 }, ɪ: { i: 1 },
    });
  });

  it("counts a two-sound sequence as one pair against a one-sound pair and its follower", () => {
    // Three roots spell /k s/ with `x`; `socks` spells /k/ with `ck` and then /s/.
    expect(counts.sequences).toEqual({ "k s": { split: 1, joint: { x: 3 } } });
  });
});

describe("pair bigram table (#604 W4)", () => {
  const { pairs, follows } = fitPairBigramTable([
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
  ]);
  const at = (key: string) => pairs.indexOf(key);

  it("numbers pairs after the root edge, most frequent first, ties by key", () => {
    expect(pairs).toEqual(["", "o ɑ", "s s", "x k s", "b b", "ck k"]);
  });

  it("counts what follows each pair, with the edge opening and closing every root", () => {
    const followers = (key: string) => {
      const flat = follows[at(key)];
      return Object.fromEntries(Array.from({ length: flat.length / 2 }, (_, k) => [pairs[flat[2 * k]], flat[2 * k + 1]]));
    };
    expect(followers("")).toEqual({ "o ɑ": 1, "s s": 1, "b b": 1 });
    expect(followers("o ɑ")).toEqual({ "x k s": 2, "ck k": 1 });
    expect(followers("s s")).toEqual({ "": 1, "o ɑ": 1 });
    expect(followers("x k s")).toEqual({ "": 2 });
    // Each of the nine pairs follows something once, and each of the three roots ends once.
    expect(follows.flat().filter((_, k) => k % 2).reduce((sum, count) => sum + count, 0)).toBe(9 + 3);
  });
});

describe("pair trigram table (#604 W4)", () => {
  const roots = [
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
  ];
  const { pairs } = fitPairBigramTable(roots);
  const { pairCount, histories, follows } = fitPairTrigramTable(roots, pairs);
  const named = Array.from({ length: histories.length / 2 }, (_, k) => {
    const flat = follows[k];
    const next = Object.fromEntries(Array.from({ length: flat.length / 2 }, (_, j) => [pairs[flat[2 * j]], flat[2 * j + 1]]));
    return [`${pairs[histories[2 * k]]} | ${pairs[histories[2 * k + 1]]}`, next] as const;
  });

  it("numbers pairs as the bigram table does and keeps histories in pair order", () => {
    expect(pairCount).toBe(pairs.length);
    const keys = Array.from({ length: histories.length / 2 }, (_, k) => histories[2 * k] * pairs.length + histories[2 * k + 1]);
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
  });

  it("counts what follows two pairs, with the edge opening a root once", () => {
    // pairs: "", "o ɑ", "s s", "x k s", "b b", "ck k"
    expect(Object.fromEntries(named)).toEqual({
      " | o ɑ": { "x k s": 1 },
      " | s s": { "o ɑ": 1 },
      " | b b": { "o ɑ": 1 },
      "o ɑ | x k s": { "": 2 },
      "o ɑ | ck k": { "s s": 1 },
      "s s | o ɑ": { "ck k": 1 },
      "b b | o ɑ": { "x k s": 1 },
      "ck k | s s": { "": 1 },
    });
    // Every pair after a root's first is counted once, and each root ends once.
    expect(follows.flat().filter((_, k) => k % 2).reduce((sum, count) => sum + count, 0)).toBe(9 - 3 + 3);
  });

  it("counts what follows the letters written, with `^` for the root's start", () => {
    const { letterAndPair, lastTwoLetters, lastLetter } = fitPairTrigramTable(roots, pairs);
    const followers = (flat: readonly number[]) =>
      Object.fromEntries(Array.from({ length: flat.length / 2 }, (_, j) => [pairs[flat[2 * j]], flat[2 * j + 1]]));
    const named = (level: Record<string, readonly number[]>, key: (history: string) => string = (history) => history) =>
      Object.fromEntries(Object.entries(level).map(([history, flat]) => [key(history), followers(flat)]));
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
    // Each of the nine pairs and each of the three root ends is counted once at each letter level.
    for (const level of [lastTwoLetters, lastLetter]) {
      expect(Object.values(level).flat().filter((_, k) => k % 2).reduce((sum, count) => sum + count, 0)).toBe(9 + 3);
    }
  });
});

describe("roots left out of the fit (#604 W4)", () => {
  // CMU's readings of the letter `r`, the abbreviation `ems` and `nth`, and of real words.
  const letterR = root("r", "r=ɑ+r");
  const ems = root("ems", "e=i:+ɛ m=m s=ɛ+s");
  const nth = root("nth", "n=ɛ+n th=θ");
  const article = root("a", "a=ə");
  const ear = root("ear", "ea=ɪ r=r");
  const bee = root("bee", "b=b ee=i:");

  it("finds roots whose every letter is read by its name, in order", () => {
    expect([letterR, ems, root("baa", "b=b+i: a=eɪ a=eɪ"), root("w", "w=d+ʌ+b+ə+l+j+u")]
      .map(isReadByLetterNames)).toEqual([true, true, true, true]);
    // `a` read /ə/ is the article, not the letter; `bee` reads only its first letter by name.
    expect([article, bee, ear, nth].map(isReadByLetterNames)).toEqual([false, false, false, false]);
  });

  it("finds spellings with no vowel letter", () => {
    expect(["nth", "ms", "r", "ls"].map(hasNoVowelLetter)).toEqual([true, true, true, true]);
    expect(["a", "my", "ems", "rhythm"].map(hasNoVowelLetter)).toEqual([false, false, false, false]);
  });

  it("leaves out the same roots from all three tables", () => {
    const kept = [root("ox", "o=ɑ x=k+s"), article];
    const left = [letterR, ems, nth];
    expect([...kept, ...left].map(isLeftOutOfFit)).toEqual([false, false, true, true, true]);
    expect(fitWriterTable([...kept, ...left])).toEqual(fitWriterTable(kept));
    const bigram = fitPairBigramTable([...left, ...kept]);
    expect(bigram).toEqual(fitPairBigramTable(kept));
    expect(fitPairTrigramTable([...left, ...kept], bigram.pairs)).toEqual(fitPairTrigramTable(kept, bigram.pairs));
  });
});
