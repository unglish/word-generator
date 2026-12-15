import { describe, expect, it } from "vitest";
import type { LanguageConfig, MedialClosureSpelling } from "../config/language.js";
import { buildGraphemeMaps } from "../elements/graphemes/index.js";
import { createGenerator } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import type { Word } from "../types.js";
import { withStageDrawHook } from "./stage-streams.js";
import { generateWord, legacyEnglishConfig } from "../test-support/legacy-english.js";
import { ruleStress } from "../test-support/rule-stress.js";

const closureRule = "medialClosureSpelling";
const doubling = legacyEnglishConfig.doubling!;
const medialOnset = doubling.medialOnset!;
const closure = medialOnset.closureSpellings!;
const options = { syllableCount: 2, morphology: false } as const;
const ruleStressedEnglish = { ...legacyEnglishConfig, pronunciation: { ...legacyEnglishConfig.pronunciation, stress: ruleStress({
  type: "ot", otConfig: { noise: 4, constraints: [
    { name: "WSP", weight: 3 }, { name: "ALIGN-LEFT", weight: 6.5 }, { name: "ALIGN-RIGHT", weight: 1 },
    { name: "NONFINALITY", weight: 12, nucleusWeightAdjustments: { "ɚ": 5.5 } }, { name: "NONINITIAL", weight: 8.5 },
  ] },
}) } };

function profile(
  sound: string,
  form: Partial<MedialClosureSpelling> = {},
  base: LanguageConfig = legacyEnglishConfig,
  nucleusSpellings = closure.nucleusSpellings,
) {
  const inherited = closure.forms.find(entry => entry.phoneme === sound)!;
  return createGenerator({ ...base, doubling: {
    ...doubling, medialOnset: {
      ...medialOnset, closureSpellings: {
        nucleusSpellings,
        forms: [{ ...inherited, probability: { two: 100, three: 100, longer: 100 },
          probabilityByVowelLetters: undefined, ...form }],
      },
    },
  } });
}

function closureEdit(word: Word) {
  return word.trace!.graphemeSelections.find(choice => choice.letterRespelled?.rule === closureRule);
}

function withNucleusSpelling(sound: string, from: string, to: string): LanguageConfig {
  const graphemes = legacyEnglishConfig.graphemes.map(grapheme => grapheme.phoneme === sound && grapheme.form === from
    ? { ...grapheme, form: to } : grapheme);
  return { ...legacyEnglishConfig, graphemes, graphemeMaps: buildGraphemeMaps(graphemes).graphemeMaps };
}

describe("English vowel cues for medial closure spellings", () => {
  it("allows ck less often before a than before e", () => {
    const generate = (seed: number, roll: number) => withStageDrawHook(
      (stream, draw) => stream.stage === "finalize_root_spelling" ? roll : draw,
      () => generateWord({ ...options, trace: true, seed }),
    );
    const single = generate(1_713, 0.5);
    const beforeA = generate(1_713, 0.1);
    const beforeE = generate(1_203, 0.5);

    expect(single.written.clean).toBe("thical");
    expect(beforeA.written.clean).toBe("thickal");
    expect(closureEdit(beforeA)?.letterRespelled?.form).toBe("ck");
    expect(beforeE.written.clean).toBe("dickern");
    expect(closureEdit(beforeE)?.letterRespelled?.form).toBe("ck");
  });

  it.each([
    { sound: "k", follower: "o", seed: 2_134 },
    { sound: "tʃ", follower: "a", seed: 2_145 },
    { sound: "tʃ", follower: "o", seed: 3_639 },
  ])("keeps the existing spelling of /$sound/ before $follower", ({ sound, follower, seed }) => {
    const input = { ...options, trace: true, seed };
    const enabled = profile(sound, { beforeVowelLetters: [follower] }).generateWord(input);
    const choice = closureEdit(enabled)!;
    const english = generateWord(input);
    expect(choice.phoneme).toBe(sound);
    expect(english.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(english.pronunciation).toBe(enabled.pronunciation);
  });

  it.each([
    { sound: "k", spelling: "ck", firstSeed: 14_127 },
    { sound: "tʃ", spelling: "tch", firstSeed: 8_673 },
  ])("permits $spelling before root-final y for /i:/", ({ sound, spelling, firstSeed }) => {
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index + 1]?.phoneme === "i:" &&
        word.trace!.baseSpelling!.surface.endsWith(spelling + "y");
    }, { options, generator: profile(sound), property: `a root ending in ${spelling}y for /i:/`, firstSeed, limit: 8_000 });
    const choice = closureEdit(example.word)!;
    const guarded = profile(sound, { allowBeforeTenseFinal: undefined }).generateWord(example.options);
    expect(example.word.trace!.orthography!.chars.at(-1)?.graphemeSelectionIndex).toBe(choice.index + 1);
    expect(guarded.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(guarded.pronunciation).toBe(example.word.pronunciation);
  });

  it("requires the complete owned tense-vowel spelling for a profile that writes final ey", () => {
    const base = withNucleusSpelling("i:", "y", "ey");
    const enabled = profile("tʃ", { beforeVowelLetters: ["ey"], allowBeforeTenseFinal: { phoneme: "i:", spellings: ["ey"] } }, base);
    const example = findExample(word => !!closureEdit(word) && word.written.clean.endsWith("tchey"), {
      generator: enabled, options, property: "a tense final ey after a licensed tch", firstSeed: 8_650, limit: 20_000,
    });
    const choice = closureEdit(example.word)!;
    const restricted = profile("tʃ", { beforeVowelLetters: ["ey"] }, base).generateWord(example.options);
    expect(example.word.trace!.orthography!.chars.slice(-2).map(c => c.graphemeSelectionIndex))
      .toEqual([choice.index + 1, choice.index + 1]);
    expect(restricted.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(restricted.pronunciation).toBe(example.word.pronunciation);
  });

  it("keeps the original /k/ spelling after /ʊ/ written u", () => {
    const licensed = profile("k", {}, legacyEnglishConfig, { ...closure.nucleusSpellings, "ʊ": "u" });
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index - 1]?.phoneme === "ʊ";
    }, { generator: licensed, options, property: "an intervening k after /ʊ/ written u", firstSeed: 2_005, limit: 5_000 });
    const choice = closureEdit(example.word)!;
    expect(example.word.trace!.graphemeSelections[choice.index - 1].selected).toBe("u");
    expect(profile("k").generateWord(example.options).trace!.graphemeSelections[choice.index].letterRespelled)
      .toBeUndefined();
  });

  it("distinguishes ea from e before deciding whether to write dg", () => {
    const extended = profile("dʒ", { beforeVowelLetters: ["e", "eo", "ea"] });
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index + 1]?.selected === "ea" &&
        word.written.clean.includes("dgea");
    }, { generator: extended, options, property: "dg licensed before an ea nucleus", firstSeed: 12_486, limit: 60_000 });
    const choice = closureEdit(example.word)!;
    const guarded = profile("dʒ").generateWord(example.options);
    expect(guarded.trace!.graphemeSelections[choice.index + 1].selected).toBe("ea");
    expect(guarded.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(guarded.pronunciation).toBe(example.word.pronunciation);
  });

  it("keeps dg before the e in a rhotic er nucleus", () => {
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index + 1]?.selected === "er" &&
        word.written.clean.includes("dger");
    }, { generator: profile("dʒ"), options, property: "a dg followed by vowel-owned er", firstSeed: 20_255, limit: 5_000 });
    const choice = closureEdit(example.word)!;
    expect(example.word.trace!.orthography!.chars.filter(c => c.graphemeSelectionIndex === choice.index + 1)
      .map(c => c.char).join("")).toBe("er");
  });

  it("can write dg before a profile's lax vowel spelled eo", () => {
    const base = withNucleusSpelling("ɛ", "ea", "eo");
    const example = findExample(word => !!closureEdit(word) && word.written.clean.includes("dgeo"), {
      generator: profile("dʒ", {}, base), options, property: "an eo vowel group after medial dg",
      firstSeed: 12_486, limit: 60_000,
    });
    const choice = closureEdit(example.word)!;
    const restricted = profile("dʒ", { beforeVowelLetters: ["e"] }, base).generateWord(example.options);
    expect(example.word.trace!.graphemeSelections[choice.index + 1].selected).toBe("eo");
    expect(restricted.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(restricted.pronunciation).toBe(example.word.pronunciation);
  });

  it("keeps the audible root-final e out of a dge spelling, including before suffixes", () => {
    const permissive = profile("dʒ", { requireFollowingConsonant: false }, ruleStressedEnglish);
    const example = findExample(word => !!closureEdit(word) && word.trace!.baseSpelling!.surface.endsWith("dge") &&
      word.trace!.morphology?.realization?.emittedParts?.some(part => part.role === "suffix" && !!part.text) === true,
    { generator: permissive, options: { morphology: true },
      property: "a suffix attached after an open root ending in written e after dg", firstSeed: 1_921_345_895, limit: 3_000 });
    const choice = closureEdit(example.word)!;
    const guarded = profile("dʒ", {}, ruleStressedEnglish).generateWord(example.options);
    expect(example.word.trace!.orthography!.chars.at(-1)?.graphemeSelectionIndex).toBe(choice.index + 1);
    expect(guarded.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(guarded.pronunciation).toBe(example.word.pronunciation);
  });
});
