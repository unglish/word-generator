import { describe, expect, it } from "vitest";
import type { AlignedPair, AlignedRoot, AlignedSound } from "../corpus/writer-alignment-corpus.js";
import {
  fitPairBigramTable, fitPairJoinTable, fitPairTrigramTable, hasNoVowelLetter, isLeftOutOfFit, isReadByLetterNames,
  spellsVowelWithoutVowelLetter, withDoubledC,
} from "../corpus/writer-fit.js";

/** The vowel sounds these tests use; the aligner puts each in a nucleus. */
const VOWELS = new Set(["ə", "ɑ", "æ", "ɛ", "ɪ", "i:", "eɪ", "u", "ɚ", "aɪ"]);

/**
 * `pairs` as `letters=sound`, one pair per space, with `+` joining the two
 * sounds of a pair. Vowel sounds are nuclei, the rest onsets.
 */
function root(spelling: string, pairs: string): AlignedRoot {
  return {
    spelling, fold: 0,
    pairs: pairs.split(" ").map((text): AlignedPair => {
      const [letters, sounds] = text.split("=");
      return {
        letters,
        sounds: sounds.split("+").map((sound): AlignedSound =>
          ({
            sound, token: "", syllable: 0, slot: VOWELS.has(sound) ? "nucleus" : "onset", stress: "primary", edge: "only",
          })),
      };
    }),
  };
}

/** Each root three times, so every one-sound pair in them has the roots the pair tables need to keep it. */
const thrice = (...roots: AlignedRoot[]): AlignedRoot[] => roots.flatMap(root => [root, root, root]);

/** A pair table row's followers, named. */
const named = (pairs: readonly string[], flat: readonly number[]) =>
  Object.fromEntries(Array.from({ length: flat.length / 2 }, (_, k) => [pairs[flat[2 * k]], flat[2 * k + 1]]));

/** The trigram table's histories, named `first | second`, with their followers. */
function namedTrigrams(pairs: readonly string[], { histories, follows }: ReturnType<typeof fitPairTrigramTable>) {
  return Object.fromEntries(follows.map((flat, k) =>
    [`${pairs[histories[2 * k]]} | ${pairs[histories[2 * k + 1]]}`, named(pairs, flat)]));
}

describe("pair bigram table (#604 W4)", () => {
  const { pairs, follows } = fitPairBigramTable(thrice(
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
  ));
  const followers = (key: string) => named(pairs, follows[pairs.indexOf(key)]);

  it("numbers pairs after the root edge, most frequent first, ties by key, with a root's last sound under its end key", () => {
    // The helper gives every sound primary stress, so a last sound is keyed `+$`.
    expect(pairs).toEqual(["", "o ɑ", "x k s+$", "b b", "ck k", "s s", "s s+$"]);
  });

  it("counts what follows each pair, with the edge opening and closing every root", () => {
    expect(followers("")).toEqual({ "o ɑ": 3, "s s": 3, "b b": 3 });
    expect(followers("o ɑ")).toEqual({ "x k s+$": 6, "ck k": 3 });
    // The `s` that opens `socks` and the `s` that ends it are counted apart.
    expect(followers("s s")).toEqual({ "o ɑ": 3 });
    expect(followers("ck k")).toEqual({ "s s+$": 3 });
    expect(followers("s s+$")).toEqual({ "": 3 });
    expect(followers("x k s+$")).toEqual({ "": 6 });
    // Each of the 27 pairs follows something once, and each of the nine roots ends once.
    expect(follows.flat().filter((_, k) => k % 2).reduce((sum, count) => sum + count, 0)).toBe(27 + 9);
  });
});

describe("pair trigram table (#604 W4)", () => {
  const roots = thrice(
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
  );
  const { pairs } = fitPairBigramTable(roots);
  const trigrams = fitPairTrigramTable(roots, pairs);
  const { pairCount, histories, follows } = trigrams;

  it("numbers pairs as the bigram table does and keeps histories in pair order", () => {
    expect(pairCount).toBe(pairs.length);
    const keys = Array.from({ length: histories.length / 2 }, (_, k) => histories[2 * k] * pairs.length + histories[2 * k + 1]);
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
  });

  it("counts what follows two pairs, with the edge opening a root once", () => {
    // pairs: "", "o ɑ", "x k s+$", "b b", "ck k", "s s", "s s+$"
    expect(namedTrigrams(pairs, trigrams)).toEqual({
      " | o ɑ": { "x k s+$": 3 },
      " | s s": { "o ɑ": 3 },
      " | b b": { "o ɑ": 3 },
      "o ɑ | x k s+$": { "": 6 },
      "o ɑ | ck k": { "s s+$": 3 },
      "s s | o ɑ": { "ck k": 3 },
      "b b | o ɑ": { "x k s+$": 3 },
      "ck k | s s+$": { "": 3 },
    });
    // Every pair after a root's first is counted once, and each root ends once.
    expect(follows.flat().filter((_, k) => k % 2).reduce((sum, count) => sum + count, 0)).toBe(27 - 9 + 9);
  });
});

describe("one-sound pairs too few roots hold (#486)", () => {
  // `w` spells /w/ in three roots and `r` spells it in two, as the aligner's `r` in `croissant` does. The consonant
  // before `r` is in one root each. `x` for /k s/ is in one root too, but it spells two sounds.
  const roots = [
    ...thrice(root("win", "w=w i=ɪ n=n")),
    root("crin", "c=k r=w i=ɪ n=n"), root("prin", "p=p r=w i=ɪ n=n"),
    root("ix", "i=ɪ x=k+s"),
  ];
  const { pairs, follows } = fitPairBigramTable(roots);

  it("keeps a one-sound pair three roots hold and drops one fewer hold", () => {
    expect(pairs).toEqual(["", "i ɪ", "n n+$", "w w", "x k s+$"]);
  });

  it("drops every count that names a dropped pair and keeps the rest of its roots' counts", () => {
    // `crin` and `prin` still count `i ɪ` then `n n+$` then the edge, but nothing before or after `r w`.
    expect(Object.fromEntries(pairs.map((key, i) => [key, named(pairs, follows[i])]))).toEqual({
      "": { "i ɪ": 1, "w w": 3 },
      "i ɪ": { "n n+$": 5, "x k s+$": 1 },
      "n n+$": { "": 5 },
      "w w": { "i ɪ": 3 },
      "x k s+$": { "": 1 },
    });
    expect(namedTrigrams(pairs, fitPairTrigramTable(roots, pairs))).toEqual({
      " | i ɪ": { "x k s+$": 1 },
      " | w w": { "i ɪ": 3 },
      "i ɪ | n n+$": { "": 5 },
      "i ɪ | x k s+$": { "": 1 },
      "w w | i ɪ": { "n n+$": 3 },
    });
  });

  // `dd` for /d/ ends two roots and is inside a third, as in `add`, `odd` and `addict`; `pb` for /b/ is in two roots,
  // ending one. `l` and `i` are in three more roots.
  const pooled = [
    root("add", "a=æ dd=d"), root("ladd", "l=l a=æ dd=d"), root("addi", "a=æ dd=d i=ɪ"),
    root("apb", "a=æ pb=b"), root("apbi", "a=æ pb=b i=ɪ"),
    ...thrice(root("li", "l=l i=ɪ")),
  ];
  const fit = fitPairBigramTable(pooled);
  const rows = Object.fromEntries(fit.pairs.map((key, i) => [key, named(fit.pairs, fit.follows[i])]));

  it("counts the roots that hold a pair's letters for its sound anywhere, and keeps the pair's counts apart by end key", () => {
    expect(fit.pairs).toEqual(["", "a æ", "i ɪ+$", "l l", "dd d+$", "dd d"]);
    expect(rows["a æ"]).toEqual({ "dd d+$": 2, "dd d": 1 });
    expect(rows["dd d+$"]).toEqual({ "": 2 });
    expect(rows["dd d"]).toEqual({ "i ɪ+$": 1 });
  });

  it("drops a pair whose letters two roots in all hold for its sound, at the end and inside", () => {
    expect(fit.pairs.filter(key => key.startsWith("pb "))).toEqual([]);
    expect(rows["a æ"]).not.toHaveProperty("pb b+$");
    expect(rows["i ɪ+$"]).toEqual({ "": 5 });
  });

  it("drops a pair that only follows a dropped pair, as `u` for /ʊ/ ends only `milieu`", () => {
    // `u` spells /ʊ/ in four roots but ends only `bu`, after `b`, which one root holds.
    const roots = [root("bu", "b=b u=ʊ"), ...thrice(root("uk", "u=ʊ k=k"))];
    expect(fitPairBigramTable(roots).pairs).toEqual(["", "k k+$", "u ʊ"]);
  });
});

describe("pair join table (#604 W5)", () => {
  const { windows } = fitPairJoinTable([
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
    root("taxi", "t=t a=æ x=k+s i=i:"),
    root("links", "l=l i=ɪ n=ŋ k=k s=s"),
    root("works", "w=w or=ɚ k=k s=s"),
    root("text", "t=t e=ɛ x=k+s t=t"),
    root("kit", "k=k i=ɪ t=t"),
  ]);

  it("counts each pair that starts at two sounds some pair spells as one, joined or split, by the last letter and the sound after", () => {
    // Only /k s/ has a pair that spells both. After o at the root's end: box and ox join, socks splits. After a
    // before the vowel /i:/: taxi joins. After e before the consonant /t/: text joins. After n and after the r
    // that ends `or` for the vowel /ɚ/, at the end: links and works split.
    expect(windows).toEqual({
      "k s": { "a V i:": [1, 0], "e C t": [1, 0], "n $": [0, 1], "o $": [2, 1], "r $": [0, 1] },
    });
  });

  it("starts a root with `^`", () => {
    expect(fitPairJoinTable([root("xi", "x=k+s i=aɪ"), root("xu", "x=k+s u=u"), root("ksi", "k=k s=s i=aɪ")]).windows)
      .toEqual({ "k s": { "^ V aɪ": [1, 1], "^ V u": [1, 0] } });
  });

  it("leaves out a two-sound pair only one root holds", () => {
    // The aligner's `s` for /k s/ in `angst` is in one root: its place is not counted, joined or split. Its `t` for
    // /t w/ in `repertoire` is the only pair for those sounds, so they get no window and `twin` is not counted.
    const once = fitPairJoinTable([
      root("box", "b=b o=ɑ x=k+s"), root("ox", "o=ɑ x=k+s"), root("angst", "a=æ ng=ŋ s=k+s t=t"),
      root("repertoire", "r=r e=ɛ p=p er=ɚ t=t+w oire=ɑ"), root("twin", "t=t w=w i=ɪ n=n"),
    ]);
    expect(once.windows).toEqual({ "k s": { "o $": [2, 0] } });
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

  // The aligner's readings of `ballet`, `nephew` and `castle`, and of the English syllabic consonants and `r` for
  // /ɚ/ that it keeps.
  const ballet = root("ballet", "b=b a=æ lle=l t=eɪ");
  const nephew = root("nephew", "n=n e=ɛ ph=f e=j w=u");
  const castle = root("castle", "c=k a=æ s=s t=ə le=l");
  const giggly = root("giggly", "g=g i=ɪ gg=g l=ə+l y=i:");
  const rhythm = root("rhythm", "rh=r y=ɪ th=ð m=ə+m");
  const prism = root("prism", "p=p r=r i=ɪ s=z+ə m=m");
  const acquirer = root("acquirer", "a=ə c=k qu=w i=aɪ r=ɚ er=ɚ");

  it("finds pairs that give a vowel sound to letters with no vowel letter", () => {
    const offending = (...roots: AlignedRoot[]) => roots.flatMap(root => root.pairs.filter(spellsVowelWithoutVowelLetter));
    expect(offending(ballet, nephew, castle).map(({ letters }) => letters)).toEqual(["t", "w", "t"]);
    expect(offending(giggly, rhythm, prism, acquirer, bee, ear)).toEqual([]);
  });

  it("leaves out the same roots from all three tables", () => {
    const kept = [root("ox", "o=ɑ x=k+s"), article, giggly, rhythm, prism, acquirer];
    const left = [letterR, ems, nth, ballet, nephew, castle];
    expect([...kept, ...left].map(isLeftOutOfFit)).toEqual([...kept.map(() => false), ...left.map(() => true)]);
    const bigram = fitPairBigramTable([...left, ...kept]);
    expect(bigram).toEqual(fitPairBigramTable(kept));
    expect(fitPairTrigramTable([...left, ...kept], bigram.pairs)).toEqual(fitPairTrigramTable(kept, bigram.pairs));
    expect(fitPairJoinTable([...left, ...kept])).toEqual(fitPairJoinTable(kept));
  });
});

describe("roots corrected before the fit", () => {
  // The aligner's readings of `accurate` and `accuse`, and of words with one of the misread pairs' letters.
  const accurate = root("accurate", "a=æ c=k c=j ur=ɚ a=ə te=t");
  const corrected = root("accurate", "a=æ cc=k u=j r=ɚ a=ə te=t");
  const accuse = root("accuse", "a=ə cc=k u=j+u se=z");
  const occur = root("occur", "o=ə cc=k ur=ɚ");
  const accept = root("accept", "a=æ c=k c=s e=ɛ p=p t=t");

  it("reads the `ccur` of `accurate` as `accuse` reads its `ccu`", () => {
    expect(withDoubledC(accurate)).toEqual(corrected);
  });

  it("returns every other root itself", () => {
    for (const other of [corrected, accuse, occur, accept]) expect(withDoubledC(other)).toBe(other);
  });

  it("fits all three tables from the corrected roots", () => {
    const [raw, right] = [[accurate, accuse], [corrected, accuse]].map(roots => thrice(...roots));
    const bigram = fitPairBigramTable(raw);
    expect(bigram.pairs).not.toContain("c j");
    expect(bigram).toEqual(fitPairBigramTable(right));
    expect(fitPairTrigramTable(raw, bigram.pairs)).toEqual(fitPairTrigramTable(right, bigram.pairs));
    expect(fitPairJoinTable(raw)).toEqual(fitPairJoinTable(right));
  });
});
