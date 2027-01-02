import { describe, expect, it } from "vitest";
import type { Affix, Allomorph, BoundaryTransform, MorphologyConfig, PhonemeSelector, SoundRule, SyllableCondition } from "../../config/language.js";
import { englishConfig } from "../../config/english.js";
import { affixJoiner, readSounds } from "../../test-support/sounds.js";
import { matchesPhoneme } from "../../utils/phonemes.js";
import { createAffixFitter, type AffixPlan } from "./plan.js";

/** What each setting of an affix does, whatever the language. `suffix-words.test.ts` tests the English ones. */

const ing: Affix = { written: "ing", sounds: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }], frequency: 1, stressEffect: { kind: "none" } };
const un: Affix = { written: "un", sounds: [{ onset: [], nucleus: ["ʌ"], coda: ["n"] }], frequency: 1, stressEffect: { kind: "secondary" } };
const silent: Affix = { written: "x", sounds: { consonants: [] }, frequency: 1, stressEffect: { kind: "none" } };

const withAffixes = (affixes: Partial<MorphologyConfig>): MorphologyConfig =>
  ({ prefixes: [], suffixes: [], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 }, ...affixes });
const joinSuffix = (spelled: string, sounds: string, suffix: Affix) =>
  affixJoiner({ ...englishConfig, morphology: withAffixes({ suffixes: [suffix] }) })(spelled, sounds, { suffix: suffix.written });
const joinPrefix = (spelled: string, sounds: string, prefix: Affix) =>
  affixJoiner({ ...englishConfig, morphology: withAffixes({ prefixes: [prefix] }) })(spelled, sounds, { prefix: prefix.written });

it("joins a prefix, a suffix or both", () => {
  const join = affixJoiner({ ...englishConfig, morphology: withAffixes({ prefixes: [un], suffixes: [ing] }) });
  expect(join("blork", "ˈblɔrk", { suffix: "ing" })).toMatchObject({ word: "blorking", whole: "ˈblɔrk.ɪŋ" });
  expect(join("blork", "ˈblɔrk", { prefix: "un" })).toMatchObject({ word: "unblork", whole: "ˌʌn.ˈblɔrk" });
  expect(join("blork", "ˈblɔrk", { prefix: "un", suffix: "ing" })).toMatchObject({ word: "unblorking", whole: "ˌʌn.ˈblɔrk.ɪŋ" });
});

it("refuses an affix with a sound that the language does not list", () => {
  expect(() => joinSuffix("bat", "ˈbæt", { ...silent, sounds: { consonants: ["?"] } })).toThrow("/?/");
});

describe("sound rules", () => {
  const rule = (from: PhonemeSelector, to: string, writtenMatch: RegExp, writtenReplace: string): SoundRule =>
    ({ name: to, target: "edge", source: from, replaceSound: to, writtenMatch, writtenReplace });
  const soften = rule({ sounds: ["k"] }, "s", /k$/, "s");
  const kToT = rule({ sounds: ["k"] }, "t", /k$/, "t");

  it.each<[string, string, SoundRule[], string, string]>([
    ["change the sound and the spelling", "ˈaʊk", [soften], "assx", "ˈaʊs"],
    ["change neither where the coda would repeat a sound", "ˈaʊsk", [soften], "askx", "ˈaʊsk"],
    ["change neither where the coda would mix voices", "ˈaʊsk", [rule({ sounds: ["k"] }, "g", /k$/, "g")], "askx", "ˈaʊsk"],
    ["change neither where no coda has the sound", "ˈaʊk", [rule({ sounds: ["k"] }, "h", /k$/, "h")], "askx", "ˈaʊk"],
    ["change neither for another sound", "ˈaʊk", [{ ...soften, source: { sounds: ["g"] } }], "askx", "ˈaʊk"],
    ["change neither beside another syllable", "ˈaʊk", [{ ...soften, boundarySyllable: [{ stress: ["unstressed"] }] }], "askx", "ˈaʊk"],
    ["read the sound that the rule before them left", "ˈaʊsk", [soften, kToT, soften], "astx", "ˈaʊst"],
    ["apply in order", "ˈaʊk", [kToT, rule({ sounds: ["t"] }, "p", /t$/, "p")], "aspx", "ˈaʊp"],
    ["can change the spelling alone", "ˈaʊk", [rule({}, "k", /k$/, "z"), rule({}, "k", /z$/, "v")], "asvx", "ˈaʊk"],
    ["can change the sound alone", "ˈaʊk", [{ ...soften, writtenReplace: "k" }], "askx", "ˈaʊs"],
  ])("%s", (_rule, sounds, soundRules, word, whole) => {
    expect(joinSuffix("ask", sounds, { ...silent, soundRules })).toMatchObject({ word, whole });
  });
});

describe("boundary transforms", () => {
  const double: BoundaryTransform = { name: "double-b", match: /b$/, replace: "bb" };
  const fib = (boundarySyllable?: SyllableCondition[]) => joinSuffix("fib", "ˈfɪb", { ...ing, boundaryTransforms: [{ ...double, boundarySyllable }] }).word;

  it("apply anywhere without a condition, and where any one condition holds", () => {
    expect(fib()).toBe("fibbing");
    expect(fib([{ coda: { sounds: ["b"] } }])).toBe("fibbing");
    expect(fib([{ stress: ["unstressed"] }])).toBe("fibing");
  });

  it.each<SyllableCondition>([{ stress: [] }, { nucleus: { sounds: [] } }, { coda: { sounds: [] } }, { coda: { manner: [] } }, { coda: { place: [] } }])(
    "never hold for an empty list (%o)", (condition) => {
      expect(fib([condition])).toBe("fibing");
      expect(fib([condition, { coda: { sounds: ["b"] } }])).toBe("fibbing");
    });

  it("can name what they capture", () => {
    const boundaryTransforms = [{ name: "double", match: /(?<last>[bpt])$/, replace: "$<last>$<last>" }];
    expect(joinSuffix("fib", "ˈfɪb", { ...ing, boundaryTransforms }).word).toBe("fibbing");
  });

  it("apply in order, and one that changes nothing still blocks the next", () => {
    const boundaryTransforms = [
      { name: "rewrite", match: /^./, replace: "z" }, { name: "keep", match: /e$/, replace: "e" }, { name: "drop", match: /e$/, replace: "", blockedBy: ["keep"] },
    ];
    expect(joinSuffix("mage", "ˈmeɪdʒ", { ...silent, boundaryTransforms }).word).toBe("zagex");
    expect(joinSuffix("mage", "ˈmeɪdʒ", { ...silent, boundaryTransforms: boundaryTransforms.filter(({ name }) => name !== "keep") }).word).toBe("zagx");
  });

  it("can respell the affix, which later ones then read", () => {
    const yToI = { name: "y-to-i", match: /([^aeiou])y$/i, replace: "$1i", affixWritten: "es" };
    const addE = { name: "add-e", match: /i$/, replace: "ie", affixMatch: /^e/ };
    const plural = (boundaryTransforms: BoundaryTransform[]) => joinSuffix("cry", "ˈkraɪ", { ...silent, written: "s", boundaryTransforms }).word;
    expect(plural([yToI])).toBe("cries");
    expect(plural([yToI, addE])).toBe("criees");
    expect(plural([{ ...yToI, affixWritten: undefined }, addE])).toBe("cris");
  });

  it("change the start of the root beside a prefix", () => {
    expect(joinPrefix("ack", "ˈæk", { ...un, written: "pre", boundaryTransforms: [{ name: "drop-a", match: /^a/i, replace: "" }] }).word).toBe("preck");
  });
});

describe("allomorphs", () => {
  const form = (written: string, conditions: Pick<Allomorph, "neighbor" | "syllable">): Allomorph => ({ written, sounds: { consonants: ["z"] }, ...conditions });
  const stressed: SyllableCondition = { stress: ["primary"] };
  const ranked: Affix = {
    ...silent, written: "base",
    allomorphs: [
      form("nasal", { neighbor: { manner: ["nasal"] } }), form("velar", { neighbor: { place: ["velar"] } }),
      form("voiced-syllable", { neighbor: { voiced: true }, syllable: stressed }), form("voiced", { neighbor: { voiced: true } }),
      form("syllable", { syllable: stressed }),
    ],
  };

  it.each([
    ["ˈbɔn", "nasal"], ["ˈbɔg", "velar"], ["ˈbɔb", "voiced-syllable"], ["ˈbɔ.bəb", "voiced"], ["ˈbɔs", "syllable"], ["ˈbɔ.bəs", "base"],
  ])("gives /%s/ the first form whose conditions all hold: -%s", (sounds, written) => {
    expect(joinSuffix("", sounds, ranked).word).toBe(written);
  });

  it("reads the root's first syllable beside a prefix", () => {
    const ko: Affix = {
      ...un, written: "ko", stressEffect: { kind: "none" }, sounds: [{ onset: ["k"], nucleus: ["əʊ"], coda: [] }],
      allomorphs: [{ written: "ka", sounds: [{ onset: ["k"], nucleus: ["ə"], coda: [] }], syllable: { stress: ["unstressed"] } }],
    };
    expect(joinPrefix("balong", "bə.ˈlɔŋ", ko)).toMatchObject({ word: "kabalong", whole: "kə.bə.ˈlɔŋ" });
    expect(joinPrefix("balong", "ˈbɔ.ləŋ", ko)).toMatchObject({ word: "kobalong", whole: "kəʊ.ˈbɔ.ləŋ" });
  });
});

describe("phoneme selectors", () => {
  it.each<[PhonemeSelector, string, boolean]>([
    [{}, "p", true], [{ voiced: false }, "p", true], [{ voiced: false }, "b", false], [{ voiced: true }, "b", true],
    [{ manner: ["sibilant", "affricate"] }, "s", true], [{ manner: ["sibilant", "affricate"] }, "tʃ", true],
    [{ manner: ["stop"], place: ["alveolar"] }, "t", true], [{ manner: ["stop"], place: ["alveolar"] }, "k", false],
    [{ place: ["bilabial"] }, "b", true], [{ sounds: ["aɪ"] }, "aɪ", true], [{ sounds: ["aɪ"] }, "ɪ", false],
  ])("%j against /%s/ is %s", (selector, sound, expected) => {
    expect(englishConfig.phonology.phonemes.filter((phoneme) => phoneme.sound === sound).map((phoneme) => matchesPhoneme(phoneme, selector))).toEqual([expected]);
  });
});

describe("host conditions", () => {
  const needsConsonant: SyllableCondition[] = [{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }];
  const latin = (written: string, frequency = 10): Affix => ({ ...ing, written, frequency, hostCondition: needsConsonant });
  const native = (written: string, frequency = 10): Affix => ({ ...ing, written, frequency });
  const related = (affix: Affix): Affix => ({ ...affix, hostGroup: "linked" });
  const stressedOnly: Affix = { ...un, hostCondition: [{ stress: ["primary"] }] };

  const weighed = [latin("al", 1_000), native("ing", 20), native("ness", 80)];

  /** Fit a planned affix to a root. Counts the draws, which all give `draw`. */
  function fit(affixes: Partial<MorphologyConfig>, plan: Pick<AffixPlan, "prefix" | "suffix">, sounds: string, draw: number) {
    let draws = 0;
    const trace: NonNullable<Parameters<ReturnType<typeof createAffixFitter>["fit"]>[3]> = { template: "both" };
    const rand = () => { draws++; return draw; };
    const fitter = createAffixFitter(withAffixes(affixes));
    const { prefix, suffix } = fitter.fit({ template: "both", suffixRoll: 0, secondRoll: 1, ...plan }, readSounds(englishConfig, sounds), rand, trace);
    return { prefix: prefix?.written, suffix: suffix?.written, redraws: trace.hostRedraws, draws };
  }

  it.each<[string, { suffixes: Affix[]; sounds: string; draw?: number; gets: string; of?: number; draws?: number }]>([
    ["keep the planned suffix on a root that meets one", { suffixes: [latin("al"), native("ing")], sounds: "ˈbæt", gets: "al" }],
    ["or meets the other", { suffixes: [latin("al"), native("ing")], sounds: "ˈbɚ", gets: "al" }],
    ["keep a suffix that has no condition on any root", { suffixes: [native("ing"), latin("al")], sounds: "ˈsəʊ.fə", gets: "ing" }],
    ["take the one that fits without a draw", { suffixes: [latin("al"), latin("ous"), native("ing")], sounds: "ˈsəʊ.fə", gets: "ing", of: 1 }],
    ["draw once by weight among those that fit", { suffixes: weighed, sounds: "ˈsəʊ.fə", draw: 0.1, gets: "ing", of: 2, draws: 1 }],
    ["and give the heavier one more", { suffixes: weighed, sounds: "ˈsəʊ.fə", draw: 0.9, gets: "ness", of: 2, draws: 1 }],
    ["leave out those with no weight", { suffixes: [latin("al"), native("ing", 0), native("ness")], sounds: "ˈsəʊ.fə", draw: 0, gets: "ness", of: 1 }],
    ["prefer one of the same group", { suffixes: [related(latin("ation")), native("ing"), related(native("tion"))], sounds: "ˈsəʊ.fə", gets: "tion", of: 1 }],
    ["keep the planned one when none fits", { suffixes: [latin("al"), latin("ous"), native("ing", 0)], sounds: "ˈsəʊ.fə", gets: "al", of: 0 }],
  ])("%s", (_rule, { suffixes, sounds, draw = 0.5, gets, of, draws = 0 }) => {
    const redraws = of === undefined ? undefined : [{ planned: suffixes[0].written, selected: gets, compatibleCount: of }];
    expect(fit({ suffixes }, { suffix: suffixes[0] }, sounds, draw)).toEqual({ prefix: undefined, suffix: gets, redraws, draws });
  });

  it("read the root's first syllable for a prefix and its last for a suffix", () => {
    const prefixes = [stressedOnly, { ...un, written: "re" }, { ...un, written: "dis" }];
    const suffixes = [latin("al"), native("ing")];
    const plan = { prefix: stressedOnly, suffix: suffixes[0] };
    expect(fit({ prefixes, suffixes }, plan, "bæ.ˈbæt", 0.75)).toEqual({
      prefix: "dis", suffix: "al", redraws: [{ planned: "un", selected: "dis", compatibleCount: 2 }], draws: 1,
    });
    expect(fit({ prefixes, suffixes }, plan, "ˈbæ.fə", 0.75)).toEqual({
      prefix: "un", suffix: "ing", redraws: [{ planned: "al", selected: "ing", compatibleCount: 1 }], draws: 0,
    });
  });
});

describe("an open vowel that ends the root", () => {
  const before = (replacements: NonNullable<Affix["openFinalNucleusReplacements"]>[number]["replacements"], sources = ["ə", "ɑ"]): Affix =>
    ({ ...ing, openFinalNucleusReplacements: [{ sources, stress: ["unstressed", "secondary"], replacements }] });

  it.each<[string, string, Affix, string]>([
    ["is swapped before the suffix", "ˈsəʊ.fə", before([["ɚ", 1]]), "ˈsəʊ.fɚ.ɪŋ"],
    ["can bring consonants with it", "ˈsəʊ.fə", before([["ə", 1, ["r"]]]), "ˈsəʊ.fər.ɪŋ"],
    ["stays after an onset that bans the new vowel", "ˈsɔ.rə", before([["ɚ", 1]]), "ˈsɔ.rə.ɪŋ"],
    ["or the new consonants", "ˈsɔ.rə", before([["ə", 1, ["r"]]]), "ˈsɔ.rə.ɪŋ"],
    ["takes the next choice where the first is banned", "ˈsɔ.rə", before([["ɚ", 99], ["i:", 1]]), "ˈsɔ.ri:.ɪŋ"],
    ["stays where the new vowel cannot have its stress", "ˈpæ.ˌtɑ", before([["ɚ", 1]]), "ˈpæ.ˌtɑ.ɪŋ"],
    ["and is swapped where it can", "ˈpæ.ˌtɑ", before([["i:", 1]]), "ˈpæ.ˌti:.ɪŋ"],
    ["stays with a stress that the rule leaves out", "ˈtɑ", before([["i:", 1]]), "ˈtɑ.ɪŋ"],
    ["stays if the rule names another vowel", "ˈpæ.ˌtɑ", before([["i:", 1]], ["ə"]), "ˈpæ.ˌtɑ.ɪŋ"],
    ["stays with a consonant after it", "ˈsəʊ.fət", before([["ɚ", 1]]), "ˈsəʊ.fət.ɪŋ"],
  ])("%s", (_rule, sounds, suffix, whole) => {
    expect(joinSuffix("", sounds, suffix).whole).toBe(whole);
  });
});
