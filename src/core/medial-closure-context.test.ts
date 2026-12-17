import { describe, expect, it } from "vitest";
import type { LanguageConfig, MedialClosureSpelling } from "../config/language.js";
import { buildGraphemeMaps } from "../elements/graphemes/index.js";
import { createGenerator } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import type { Word, WordGenerationOptions } from "../types.js";
import { withStageDrawHook } from "./stage-streams.js";
import { generateWord, legacyEnglishConfig } from "../test-support/legacy-english.js";
import { ruleStress } from "../test-support/rule-stress.js";
import { withPhonemeWeights } from "../test-support/phoneme-weights.js";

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

// A /k/ before a root-final /i:/ written y is rare in English roots. The legacy-weighted
// engine reads phoneme weights, so weighting those sounds up makes the shape common.
const nucleusFactors: Record<string, number> = { "i:": 30, "ɪ": 10 };
const dʒBoost = withPhonemeWeights({ ...legacyEnglishConfig, rootEngine: "legacy-weighted" }, phoneme =>
  phoneme.sound === "dʒ" ? { ...phoneme, onset: phoneme.onset! * 20 } : phoneme);
const ruleStressedDʒ = withPhonemeWeights({
  ...ruleStressedEnglish, rootEngine: "legacy-weighted",
}, phoneme => phoneme.sound === "dʒ" ? { ...phoneme, onset: phoneme.onset! * 20 } : phoneme);

const kBeforeFinalI = withPhonemeWeights({ ...legacyEnglishConfig, rootEngine: "legacy-weighted" }, phoneme =>
  phoneme.sound === "k" ? { ...phoneme, onset: phoneme.onset! * 100 }
    : phoneme.sound in nucleusFactors ? { ...phoneme, nucleus: phoneme.nucleus! * nucleusFactors[phoneme.sound] } : phoneme);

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

function withNucleusSpelling(sound: string, from: string, to: string, base: LanguageConfig = legacyEnglishConfig): LanguageConfig {
  const graphemes = base.graphemes.map(grapheme => grapheme.phoneme === sound && grapheme.form === from
    ? { ...grapheme, form: to } : grapheme);
  return { ...base, graphemes, graphemeMaps: buildGraphemeMaps(graphemes).graphemeMaps };
}

describe("English vowel cues for medial closure spellings", () => {
  it("allows ck less often before a than before e", () => {
    const rolling = (roll: number) => ({ generateWord: (input?: WordGenerationOptions) => withStageDrawHook(
      (stream, draw) => stream.stage === "finalize_root_spelling" ? roll : draw,
      () => generateWord(input),
    ) });
    const ckBefore = (letter: string) => (word: Word) => {
      const choice = closureEdit(word);
      return choice?.phoneme === "k" && word.trace!.graphemeSelections[choice.index + 1].selected.startsWith(letter);
    };
    const beforeA = findExample(ckBefore("a"), {
      generator: rolling(0.1), options, property: "a medial ck before a at a roll of 0.1", limit: 9_000,
    });
    const beforeE = findExample(ckBefore("e"), {
      generator: rolling(0.5), options, property: "a medial ck before e at a roll of 0.5", limit: 12_000,
    });
    const single = rolling(0.5).generateWord(beforeA.options);
    const index = closureEdit(beforeA.word)!.index;

    expect(closureEdit(beforeA.word)?.letterRespelled?.form).toBe("ck");
    expect(closureEdit(single)).toBeUndefined();
    expect(single.trace!.graphemeSelections[index].emitted).toBe(beforeA.word.trace!.graphemeSelections[index].selected);
    expect(single.pronunciation).toBe(beforeA.word.pronunciation);
    expect(closureEdit(beforeE.word)?.letterRespelled?.form).toBe("ck");
  });

  it.each([
    { sound: "k", follower: "o", limit: 40_000 },
    { sound: "tʃ", follower: "a", limit: 9_000 },
    { sound: "tʃ", follower: "o", limit: 20_000 },
  ])("keeps the existing spelling of /$sound/ before $follower", ({ sound, follower, limit }) => {
    const { word: enabled, options: input } = findExample(word => !!closureEdit(word), {
      generator: profile(sound, { beforeVowelLetters: [follower] }), options,
      property: `a medial /${sound}/ closure licensed before ${follower}`, limit,
    });
    const choice = closureEdit(enabled)!;
    const english = generateWord(input);
    expect(choice.phoneme).toBe(sound);
    expect(english.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(english.pronunciation).toBe(enabled.pronunciation);
  });

  it.each([
    { sound: "k", spelling: "ck", base: kBeforeFinalI, firstSeed: 0, limit: 12_000 },
    { sound: "tʃ", spelling: "tch", base: legacyEnglishConfig, firstSeed: 8_673, limit: 8_000 },
  ])("permits $spelling before root-final y for /i:/", ({ sound, spelling, base, firstSeed, limit }) => {
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index + 1]?.phoneme === "i:" &&
        word.trace!.baseSpelling!.surface.endsWith(spelling + "y");
    }, { options, generator: profile(sound, {}, base), property: `a root ending in ${spelling}y for /i:/`, firstSeed, limit });
    const choice = closureEdit(example.word)!;
    const guarded = profile(sound, { allowBeforeTenseFinal: undefined }, base).generateWord(example.options);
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
    // Make the rare /ʊ.k/ boundary common to both spelling profiles.
    const { pronunciation } = legacyEnglishConfig;
    const fitted = { ...pronunciation.stress.fitted!, finalOnsetsByContext: { "ʊ": { k: [500, 500, 500] } } } as const;
    const base = { ...legacyEnglishConfig, pronunciation: { ...pronunciation, stress: { fitted, nucleus: pronunciation.stress.nucleus } } };
    const licensed = profile("k", {}, base, { ...closure.nucleusSpellings, "ʊ": "u" });
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index - 1]?.phoneme === "ʊ";
    }, { generator: licensed, options, property: "an intervening k after /ʊ/ written u", firstSeed: 2_005, limit: 10_000 });
    const choice = closureEdit(example.word)!;
    expect(example.word.trace!.graphemeSelections[choice.index - 1].selected).toBe("u");
    const guarded = profile("k", {}, base).generateWord(example.options);
    expect(guarded.pronunciation).toBe(example.word.pronunciation);
    expect(guarded.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
  });

  it("distinguishes ea from e before deciding whether to write dg", () => {
    const extended = profile("dʒ", { beforeVowelLetters: ["e", "eo", "ea"] }, dʒBoost);
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index + 1]?.selected === "ea" &&
        word.written.clean.includes("dgea");
    }, { generator: extended, options, property: "dg licensed before an ea nucleus", firstSeed: 2_900, limit: 20_000 });
    const choice = closureEdit(example.word)!;
    const guarded = profile("dʒ", {}, dʒBoost).generateWord(example.options);
    expect(guarded.trace!.graphemeSelections[choice.index + 1].selected).toBe("ea");
    expect(guarded.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(guarded.pronunciation).toBe(example.word.pronunciation);
  });

  it("keeps dg before the e in a rhotic er nucleus", () => {
    const base = profile("dʒ", {}, dʒBoost);
    const example = findExample(word => {
      const choice = closureEdit(word);
      return !!choice && word.trace!.graphemeSelections[choice.index + 1]?.selected === "er" &&
        word.written.clean.includes("dger");
    }, { generator: base, options, property: "a dg followed by vowel-owned er", firstSeed: 600, limit: 5_000 });
    const choice = closureEdit(example.word)!;
    expect(example.word.trace!.orthography!.chars.filter(c => c.graphemeSelectionIndex === choice.index + 1)
      .map(c => c.char).join("")).toBe("er");
  });

  it("can write dg before a profile's lax vowel spelled eo", () => {
    const base = withNucleusSpelling("ɛ", "ea", "eo", dʒBoost);
    const example = findExample(word => !!closureEdit(word) && word.written.clean.includes("dgeo"), {
      generator: profile("dʒ", {}, base), options, property: "an eo vowel group after medial dg",
      firstSeed: 2_900, limit: 20_000,
    });
    const choice = closureEdit(example.word)!;
    const restricted = profile("dʒ", { beforeVowelLetters: ["e"] }, base).generateWord(example.options);
    expect(example.word.trace!.graphemeSelections[choice.index + 1].selected).toBe("eo");
    expect(restricted.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(restricted.pronunciation).toBe(example.word.pronunciation);
  });

  it("keeps the audible root-final e out of a dge spelling, including before suffixes", () => {
    const base = withNucleusSpelling("ə", "a", "e", ruleStressedDʒ);
    const permissive = profile("dʒ", { requireFollowingConsonant: false }, base);
    const example = findExample(word => !!closureEdit(word) && word.trace!.baseSpelling!.surface.endsWith("dge") &&
      word.trace!.morphology?.realization?.emittedParts?.some(part => part.role === "suffix" && !!part.text) === true,
    { generator: permissive, options: { ...options, morphology: true },
      property: "a suffix attached after an open root ending in written e after dg", firstSeed: 0, limit: 3_000 });
    const choice = closureEdit(example.word)!;
    const guarded = profile("dʒ", {}, base).generateWord(example.options);
    expect(example.word.trace!.orthography!.chars.at(-1)?.graphemeSelectionIndex).toBe(choice.index + 1);
    expect(guarded.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(guarded.pronunciation).toBe(example.word.pronunciation);
  });
});
