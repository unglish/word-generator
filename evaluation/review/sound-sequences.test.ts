import { describe, expect, it } from "vitest";
import {
  PSEUDOCOUNT, formatRanking, matchSyllableCounts, onsetInventory, rankSequences, resyllabify, rootFromAligned, sequencesOf, type SoundRoot, type SoundSyllable,
} from "../corpus/sound-sequences.js";
import type { AlignedRoot } from "../corpus/writer-alignment-corpus.js";

// Made-up phoneme ids: the module knows no sound by name.
const sounds = (text: string) => text.split(" ").filter(Boolean);
const syllable = (onset: string, nucleus: string, coda: string, stressed = false): SoundSyllable =>
  ({ onset: sounds(onset), nucleus: sounds(nucleus), coda: sounds(coda), stressed });
const root = (label: string, ...syllables: SoundSyllable[]): SoundRoot => ({ label, syllables });

describe("sequencesOf", () => {
  it("takes every run of two and three symbols that crosses a boundary, with the root's edges and stress", () => {
    const tax = root("tax", syllable("t", "a", "k s", true), syllable("p", "o", ""));
    expect([...sequencesOf(tax)].sort()).toEqual([
      "# t", "# t ˈa", "k s p", "o #", "p o", "p o #", "s p", "s p o", "t ˈa", "t ˈa k", "ˈa k", "ˈa k s",
    ].sort());
  });

  it("leaves out a run inside one onset or one coda, unless it touches the root's edge", () => {
    const found = sequencesOf(root("astro", syllable("", "a", ""), syllable("s t r", "o", "n k")));
    expect(found.has("s t")).toBe(false);
    expect(found.has("s t r")).toBe(false);
    expect(found.has("a s t")).toBe(true);
    expect(found.has("n k #")).toBe(true);
    expect(sequencesOf(root("st", syllable("s t", "a", ""))).has("# s t")).toBe(true);
  });

  it("counts a sequence once per root", () => {
    const ranking = rankSequences([], [root("tata", syllable("t", "a", ""), syllable("t", "a", ""))], 1);
    expect(ranking.rows.find((row) => row.sequence === "t a")?.generated.roots).toBe(1);
  });
});

describe("resyllabify", () => {
  const starts = (onset: string, count: number) => Array.from({ length: count }, (_, i) => root(`${onset}${i}`, syllable(onset, "a", "")));

  it("admits an onset that starts enough roots, and always the empty onset", () => {
    const onsets = onsetInventory([...starts("s p", 3), ...starts("p", 2)], 3);
    expect([...onsets].sort()).toEqual(["", "s p"]);
  });

  it("gives the next syllable the longest licensed tail of the run and keeps nuclei and stress", () => {
    const onsets = new Set(["", "p", "s p"]);
    const split = resyllabify(root("x", syllable("", "a", "k", true), syllable("s p", "o", "t")), onsets);
    expect(split.syllables).toEqual([syllable("", "a", "k", true), syllable("s p", "o", "t")]);
    const moved = resyllabify(root("x", syllable("", "a", "k s p", true), syllable("", "o", "")), onsets);
    expect(moved.syllables).toEqual([syllable("", "a", "k", true), syllable("s p", "o", "")]);
    const unlicensed = resyllabify(root("x", syllable("", "a", ""), syllable("k t", "o", "")), onsets);
    expect(unlicensed.syllables).toEqual([syllable("", "a", "k t"), syllable("", "o", "")]);
  });
});

describe("rootFromAligned", () => {
  it("groups the corpus's sounds by syllable and slot, with each syllable's stress", () => {
    const sound = (value: string, syllableIndex: number, slot: "onset" | "nucleus" | "coda", stress: "primary" | "unstressed") =>
      ({ sound: value, token: value.toUpperCase(), syllable: syllableIndex, slot, stress, edge: syllableIndex ? "final" : "initial" } as const);
    const record: AlignedRoot = { spelling: "taxi", fold: 0, pairs: [
      { letters: "t", sounds: [sound("t", 0, "onset", "primary")] },
      { letters: "a", sounds: [sound("a", 0, "nucleus", "primary")] },
      { letters: "x", sounds: [sound("k", 0, "coda", "primary"), sound("s", 1, "onset", "unstressed")] },
      { letters: "i", sounds: [sound("i", 1, "nucleus", "unstressed")] },
    ] };
    expect(rootFromAligned(record)).toEqual(root("taxi", syllable("t", "a", "k", true), syllable("s", "i", "")));
  });
});

describe("rankSequences", () => {
  const many = (count: number, make: (i: number) => SoundRoot) => Array.from({ length: count }, (_, i) => make(i));
  const plain = (i: number) => root(`plain${i}`, syllable("t", "a", ""));

  it("orders by the ratio of shares, with a pseudocount for a sequence the dictionary lacks", () => {
    const dictionary = [...many(2, (i) => root(`d-pa${i}`, syllable("p", "a", ""))), ...many(8, plain)];
    const generated = [
      ...many(4, (i) => root(`g-pa${i}`, syllable("p", "a", ""))),
      ...many(3, (i) => root(`g-ka${i}`, syllable("k", "a", ""))),
      ...many(3, plain),
    ];
    const ranking = rankSequences(dictionary, generated, 3);
    const ratio = (generatedCount: number, dictionaryCount: number) =>
      ((generatedCount + PSEUDOCOUNT) / generated.length) / ((dictionaryCount + PSEUDOCOUNT) / dictionary.length);
    const ka = ranking.rows.find((row) => row.sequence === "# k a")!;
    expect(ka.dictionary.roots).toBe(0);
    expect(ka.ratio).toBeCloseTo(ratio(3, 0));
    expect(ranking.rows.find((row) => row.sequence === "# p a")!.ratio).toBeCloseTo(ratio(4, 2));
    expect(ranking.rows.map((row) => row.sequence)).toEqual([
      "# k", "# k a", "k a", "k a #", "# p", "# p a", "p a", "p a #", "a #", "# t", "# t a", "t a", "t a #",
    ]);
    expect(ka.generated.examples).toEqual(["g-ka0", "g-ka1", "g-ka2"]);
  });

  it("compares with the dictionary at the sample's syllable counts", () => {
    const short = (i: number) => root(`s${i}`, syllable("t", "a", "n"));
    const long = (i: number) => root(`l${i}`, syllable("p", "o", ""), syllable("k", "i", ""));
    // Within each syllable count both sides are the same. Only the mix differs: 3 in 4 short against 1 in 4.
    const dictionary = [...many(10, short), ...many(30, long)];
    const generated = [...many(60, short), ...many(20, long)];
    expect(matchSyllableCounts(dictionary, generated)).toEqual([
      { syllables: 1, generated: 60, dictionary: 10, weight: 3 },
      { syllables: 2, generated: 20, dictionary: 30, weight: 1 / 3 },
    ]);
    const ranking = rankSequences(dictionary, generated, 1);
    const an = ranking.rows.find((row) => row.sequence === "a n")!;
    expect(an.dictionary.roots).toBe(10);
    expect(an.matchedRoots).toBeCloseTo(30);
    expect(an.ratio).toBeCloseTo((60.5 / 80) / (30.5 / 40));
  });

  it("gives a syllable count only one side has no weight", () => {
    const dictionary = [root("d1", syllable("t", "a", "")), root("d2", syllable("p", "o", ""), syllable("k", "i", ""))];
    const generated = [root("g1", syllable("t", "a", "")), root("g3", ...many(3, plain).flatMap(({ syllables }) => syllables))];
    expect(matchSyllableCounts(dictionary, generated).map(({ syllables, weight }) => [syllables, weight])).toEqual([[1, 1], [2, 0], [3, 0]]);
    expect(rankSequences(dictionary, generated, 1).matchedDictionaryRoots).toBe(1);
  });

  it("breaks an exact tie of ratios by the larger count, then by the sequence, and drops sequences under the minimum", () => {
    // 1 of 5 against none of 2, and 4 of 5 against 1 of 2: with the pseudocount both ratios are 1.2.
    const dictionary = [root("dq", syllable("q", "e", "")), root("dz", syllable("z", "o", ""))];
    const generated = [root("gx", syllable("x", "e", "")), ...many(4, (i) => root(`gq${i}`, syllable("q", "e", "")))];
    expect(rankSequences(dictionary, generated, 1).rows.map((row) => row.sequence)).toEqual([
      "e #", "# q", "# q e", "q e", "q e #", "# x", "# x e", "x e", "x e #",
    ]);
    expect(rankSequences(dictionary, generated, 2).rows.map((row) => row.sequence)).toEqual(["e #", "# q", "# q e", "q e", "q e #"]);
  });

  it("names vowels no dictionary root has, with their stress, and marks their rows", () => {
    const dictionary = [root("d", syllable("t", "a", "", true))];
    const generated = many(2, (i) => root(`g${i}`, syllable("t", "a", ""), syllable("t", "a", "", true)));
    const ranking = rankSequences(dictionary, generated, 1);
    expect([...ranking.vowelsOnlyGenerated]).toEqual([["a", 2]]);
    const lines = formatRanking(ranking, 100);
    expect(lines.find((line) => line.includes("`# t a`"))).toContain("`# t a` °");
    expect(lines.find((line) => line.includes("`t ˈa #`"))).not.toContain("°");
  });

  it("gives the same lines for the same roots", () => {
    const dictionary = many(5, (i) => root(`d${i}`, syllable(i % 2 ? "p" : "t", "a", "k", true), syllable("s", "o", "")));
    const generated = many(7, (i) => root(`g${i}`, syllable(i % 3 ? "k" : "t", "a", "", true), syllable("s", "o", "n")));
    expect(formatRanking(rankSequences(dictionary, generated, 1), 50)).toEqual(formatRanking(rankSequences(dictionary, generated, 1), 50));
  });
});
