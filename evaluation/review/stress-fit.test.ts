import { describe, expect, it } from "vitest";
import { fitStressTable, NO_PRIMARY_RULE, ONE_SYLLABLE_RULE, SEVERAL_PRIMARIES_RULE } from "../corpus/stress-fit.js";
import type { AlignedPair, AlignedRoot, AlignedSound } from "../corpus/writer-alignment-corpus.js";
import { LEFT_OUT_RULE } from "../corpus/writer-fit.js";

const LEVELS = { P: "primary", S: "secondary", U: "unstressed" } as const;

/**
 * A root from one word per syllable: its level, then `onset-nucleus-coda`
 * with sounds joined by `+`, as `P:b-æ-n` or `U:-ə-`. Each sound is one pair,
 * spelled `a` for a nucleus sound and `b` for a consonant.
 */
function root(text: string): AlignedRoot {
  const pairs = text.split(" ").flatMap((syllable, index): AlignedPair[] => {
    const [level, sounds] = syllable.split(":");
    return sounds.split("-").flatMap((slot, at) => slot.split("+").filter(Boolean).map((sound): AlignedPair => {
      const aligned: AlignedSound = {
        sound, token: "", syllable: index, slot: (["onset", "nucleus", "coda"] as const)[at],
        stress: LEVELS[level as keyof typeof LEVELS], edge: "medial",
      };
      return { letters: at === 1 ? "a" : "b", sounds: [aligned] };
    }));
  });
  return { spelling: pairs.map(({ letters }) => letters).join(""), fold: 0, pairs };
}

describe("fitted stress table (#640 ST1)", () => {
  it("counts each root's pattern by syllable count, and each syllable's level by position, nucleus and closure", () => {
    const counts = fitStressTable([
      root("P:b-ɪ- U:b-ə-n"),
      root("P:-ɪ- U:b-ə-n+z"),
      root("U:-ə- P:b-aɪ-n"),
      root("P:b-æ-n U:-ə- S:b-ɪ-n"),
      root("P:b-j+u- U:b-ɪ-n U:-ɪ-"),
    ]);
    expect(counts.roots).toBe(5);
    expect(counts.patterns).toEqual({ 2: { PU: 2, UP: 1 }, 3: { PUS: 1, PUU: 1 } });
    expect(counts.finalSingleOnsets).toEqual({ b: [1, 1, 2] });
    expect(counts.finalSchwaCodas).toEqual({ b: { n: 1 } });
    expect(counts.nuclei).toEqual({
      initial: { "j u": { open: [1, 0, 0] }, "æ": { closed: [1, 0, 0] }, "ə": { open: [0, 0, 1] }, "ɪ": { open: [2, 0, 0] } },
      medial: { "ə": { open: [0, 0, 1] }, "ɪ": { closed: [0, 0, 1] } },
      final: { "aɪ": { closed: [1, 0, 0] }, "ə": { closed: [0, 0, 2] }, "ɪ": { open: [0, 0, 1], closed: [0, 1, 0] } },
    });
    expect(Object.keys(counts.patterns)).toEqual(["2", "3"]);
    expect(Object.keys(counts.nuclei.initial)).toEqual(["j u", "æ", "ə", "ɪ"]);
  });

  it("leaves out a root with one syllable, with no primary or with two, and counts each rule", () => {
    const vowelless: AlignedRoot = { ...root("P:b-ɪ- U:b-ə-"), spelling: "bbbb" };
    const counts = fitStressTable([
      root("P:b-ɪ- U:b-ə-"),
      vowelless,
      root("P:b-ɪ-n"),
      root("P:b-ɪ- P:b-aɪ-"),
      root("P:b-ɪ- U:b-ə- P:b-aɪ-"),
      root("S:b-ɪ- U:b-ə-"),
    ]);
    expect(counts.roots).toBe(1);
    expect(counts.finalSingleOnsets).toEqual({ b: [0, 0, 1] });
    expect(counts.leftOut).toEqual([
      { rule: LEFT_OUT_RULE, roots: 1 },
      { rule: ONE_SYLLABLE_RULE, roots: 1 },
      { rule: NO_PRIMARY_RULE, roots: 1 },
      { rule: SEVERAL_PRIMARIES_RULE, roots: 2 },
    ]);
    expect(counts.patterns).toEqual({ 2: { PU: 1 } });
    expect(counts.nuclei).toEqual({
      initial: { "ɪ": { open: [1, 0, 0] } }, medial: {}, final: { "ə": { open: [0, 0, 1] } },
    });
  });

  it("counts single onset phones, including affricates, but excludes clusters and earlier syllables", () => {
    const counts = fitStressTable([
      root("P:h-æ- U:dʒ-ə-"),
      root("P:w-ɪ- U:k+w-ə-"),
      root("U:b-ə- P:-ɪ-"),
    ]);
    expect(counts.finalSingleOnsets).toEqual({ dʒ: [0, 0, 1] });
  });

  it("groups unstressed final single onsets by preceding phone and number of coda phones", () => {
    const counts = fitStressTable([
      root("P:b-eɪ- U:ʃ-ə-n"), root("P:b-eɪ- U:ʃ-ə-n"),
      root("P:b-eɪ- U:ʃ-ɪ-"), root("P:b-eɪ- U:ʃ-ə-n+z"),
      root("P:b-eɪ- U:ʃ-ɪ-n+t+s"), root("P:b-ɪ-n+t U:dʒ-ɪ-tʃ"),
      root("P:b-eɪ- U:s+t-ə-n"), root("P:b-eɪ- U:-ə-n"),
      root("P:b-eɪ- U:ʃ-ə-n S:d-ɪ-n"), root("S:b-eɪ- U:ʃ-ə-n"),
    ]);
    expect(counts.finalOnsetsByContext).toEqual({ eɪ: { ʃ: [1, 2, 2] }, t: { dʒ: [0, 1, 0] } });
  });

  it("counts only unstressed final schwas with a single phone on each side", () => {
    const counts = fitStressTable([
      root("P:b-æ- U:ʃ-ə-n"), root("P:w-ɪ- U:ʃ-ə-n"),
      root("P:b-æ- U:ʃ-ə-l"), root("P:b-æ- U:dʒ-ə-tʃ"),
      root("U:ʃ-ə-m P:b-ɪ-"), root("P:b-æ- S:ʃ-ə-m"),
      root("P:b-æ- U:ʃ-ɪ-m"), root("P:b-æ- U:ʃ-j+ə-m"),
      root("P:b-æ- U:k+w-ə-n"), root("P:b-æ- U:ʃ-ə-n+z"),
      root("P:b-æ- U:-ə-n"), root("P:b-æ- U:ʃ-ə-"),
      root("S:b-æ- U:ʃ-ə-m"),
    ]);
    expect(counts.finalSchwaCodas).toEqual({ ʃ: { n: 2, l: 1 }, dʒ: { tʃ: 1 } });
  });

  it("orders patterns most frequent first, and ties level by level with primary before secondary before unstressed", () => {
    const once = ["U:-ə- S:-ɪ- P:-æ-", "U:-ə- P:-ɪ- S:-æ-", "S:-ə- P:-ɪ- U:-æ-", "P:-ə- U:-ɪ- S:-æ-", "P:-ə- S:-ɪ- U:-æ-"];
    const twice = "U:-ə- U:-ɪ- P:-æ-";
    const { patterns } = fitStressTable([...once, twice, twice].map(root));
    expect(Object.entries(patterns[3])).toEqual([["UUP", 2], ["PSU", 1], ["PUS", 1], ["SPU", 1], ["UPS", 1], ["USP", 1]]);
  });
});
