import { describe, expect, it } from "vitest";
import type { GraphemeTrace, MorphologyTrace, WordTrace } from "../../src/core/trace.js";
import type { Phoneme, Syllable, Word } from "../../src/types.js";
import { classifyWord, METRIC_DEFINITIONS, wordStrata, type MetricId, type OlderTrace } from "./metrics.js";

const phoneme = (sound: string, reduced = false): Phoneme =>
  ({ sound, reduced, voiced: true, mannerOfArticulation: "midVowel", placeOfArticulation: "central", startWord: 1, midWord: 1, endWord: 1 });

const marks = { "'": "ˈ", ",": "ˌ" } as const;
/** Syllables such as "'æt ə": a stress mark, a vowel, which an asterisk reduces, and one-letter coda sounds. */
const read = (text: string): Syllable[] => text.split(" ").map(syllable => {
  const [, mark = "", vowel, star, coda] = /^(['",]?)(eɪ|[^ptk*])(\*?)(.*)$/.exec(syllable) ?? [];
  return {
    onset: [], nucleus: [phoneme(vowel, star === "*")], coda: [...coda].map(sound => phoneme(sound)),
    stress: mark === "'" || mark === "," ? marks[mark] : undefined,
  };
});

function traced(sounds: string, trace: Partial<WordTrace> & OlderTrace = {}): Word {
  const syllables = read(sounds);
  const base: WordTrace = {
    writer: "fitted-pair-trigram", syllableCount: syllables.length, targetPhonemeCount: 1, syllablePlans: [], structural: [], stages: [],
    graphemeSelections: [], repairs: [],
  };
  return { syllables, pronunciation: "", written: { clean: "fixture", hyphenated: "fixture" }, trace: { ...base, ...trace } };
}
const suffixed: MorphologyTrace = { template: "suffixed", suffix: "ing" };

it("requires a trace, because an untraced word would look clean", () => {
  const untraced: Word = { ...traced("'æt"), trace: undefined };
  expect(() => classifyWord(untraced)).toThrow("trace: true");
  expect(() => wordStrata(untraced)).toThrow("trace: true");
});

describe("the words a metric applies to", () => {
  it.each([
    ["'æt", ["words", "monosyllables"]],
    ["'æt æt", ["words", "polysyllables", "disyllables"]],
    ["'æt æt æt", ["words", "polysyllables"]],
  ])("counts the syllables of the finished word /%s/", (sounds, expected) => {
    const strata = Object.entries(wordStrata(traced(sounds, { syllableCount: 1 })));
    expect(strata.filter(([, belongs]) => belongs).map(([name]) => name)).toEqual(expected);
  });

  it.each<[string, MorphologyTrace | undefined, OlderTrace["summary"], boolean]>([
    ["a suffix", suffixed, undefined, true],
    ["a prefix", { template: "prefixed", prefix: "un" }, undefined, true],
    ["a bare plan", { template: "bare" }, undefined, false],
    ["a plan without its affix", { template: "suffixed" }, undefined, false],
    ["no plan", undefined, { morphologyApplied: true }, false],
    ["a suffix that an older generator attached", suffixed, { morphologyApplied: true }, true],
    ["a suffix that an older generator planned but did not attach", suffixed, { morphologyApplied: false }, false],
  ])("takes a word with %s for affixed: %#", (_, morphology, summary, affixed) => {
    expect(wordStrata(traced("'æt", { morphology, summary })).affixedWords).toBe(affixed);
  });

  it("observes nothing in a word outside a metric's own group", () => {
    for (const word of [traced("ə"), traced("æt æt"), traced("'æt ,æt æt", { morphology: suffixed })]) {
      const [observed, strata] = [classifyWord(word), wordStrata(word)];
      const outside = METRIC_DEFINITIONS.filter(({ denominator }) => !strata[denominator]);
      expect(outside.filter(({ id }) => observed[id])).toEqual([]);
    }
  });
});

it.each<[MetricId, string[], string[]]>([
  ["polysyllable_missing_primary", ["æt æt", "æt ,æt"], ["æt", "'æt æt"]],
  ["polysyllable_multiple_primary", ["'æt 'æt"], ["'æt ,æt", "'æt"]],
  ["primary_schwa", ["'ə æt"], ["'ɪ* æt", ",ə æt", "ə"]],
  ["primary_reduced_vowel", ["'ɪ* æt"], ["'ə æt", ",ɪ* æt"]],
  ["adjacent_duplicate_coda", ["'ætt", "'æt ækk"], ["'æt æt", "'ætkt"]],
  ["disyllable_stress_clash", ["'æt ,æt", ",æt 'æt"], ["'æt 'æt", "'æt æt", ",æt 'æt æt"]],
  ["final_open_checked_vowel", ["'ɪ", "'ɛ", "'æ", "'ʌ", "'ʊ", "'ət æ"], ["'ɪt", "ə", "ɚ", "eɪ", "ɑ", "ɔ", "'æ ɑ"]],
  ["monosyllable_schwa", ["ə", "ət"], ["ʊ", "ə ət"]],
  ["monosyllable_foot_vowel", ["ʊt"], ["ət", "ʊt ʊt"]],
])("%s is in %j and not in %j", (metric, flagged, clean) => {
  expect(flagged.filter(sounds => !classifyWord(traced(sounds))[metric])).toEqual([]);
  expect(clean.filter(sounds => classifyWord(traced(sounds))[metric])).toEqual([]);
});

it("finds a letter choice whose weights are all zero, but not one without a choice", () => {
  const choice = (...weights: [string, number][]): GraphemeTrace =>
    ({ index: 0, phoneme: "z", position: "coda", syllableIndex: 0, weights, roll: 0, emitted: "z" });
  const observe = (...graphemeSelections: GraphemeTrace[]) => classifyWord(traced("'æt", { graphemeSelections })).zero_weight_grapheme_choice;
  expect(observe(choice(), choice(["z", 0]), choice(["s", 0], ["z", 1]))).toBe(false);
  expect(observe(choice(["z", 1]), choice(["s", 0], ["ze", 0]))).toBe(true);
});

describe("words of older generators", () => {
  it("counts a sound put between a root and an affix, but not one inside the root", () => {
    const observe = (event: string, morphology?: MorphologyTrace) =>
      classifyWord(traced("'æt æt", { morphology, structural: JSON.parse(`[{"event":"${event}"}]`) })).morphology_hiatus_bridge;
    expect(observe("morphPrefixHiatusFallback", suffixed)).toBe(true);
    expect(observe("morphSuffixHiatusFallback", suffixed)).toBe(true);
    expect(observe("morphSuffixHiatusFallback")).toBe(false);
    expect(observe("vowelHiatusFallback", suffixed)).toBe(false);
  });

  it.each<[string, Partial<WordTrace> & OlderTrace, { missing: boolean; mismatch: boolean }]>([
    ["the legacy writer's letters", { writer: "legacy", orthography: { surface: "fixture" } }, { missing: false, mismatch: false }],
    ["letters that spell another word", { writer: "legacy", orthography: { surface: "fixtures" } }, { missing: false, mismatch: true }],
    ["a legacy word without them", { writer: "legacy" }, { missing: true, mismatch: false }],
    ["a word from before writers had names", { writer: undefined }, { missing: true, mismatch: false }],
    ["a fitted writer, which never recorded them", {}, { missing: false, mismatch: false }],
  ])("checks the letters recorded with a word: %s", (_, trace, { missing, mismatch }) => {
    expect(classifyWord(traced("'æt", trace))).toMatchObject({ orthography_trace_missing: missing, orthography_surface_mismatch: mismatch });
  });
});
