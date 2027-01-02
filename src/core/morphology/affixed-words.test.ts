import { describe, expect, it } from "vitest";
import type { Affix, MorphologyConfig, TemplateWeights } from "../../config/language.js";
import { createGenerator, englishConfig, generateWords, type LanguageConfig } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";
import { writeSounds } from "../../test-support/sounds.js";
import type { MorphologyTemplate, Word } from "../../types.js";

/** Affixes in samples of generated words. `suffix-words.test.ts` and `affix-rules.test.ts` test single joins. */

/** English gives these only to a root that ends in a consonant or "er". */
const LATIN = ["ous", "ive", "al", "ity", "ist", "ize", "ism", "ary", "ory", "ery", "ian", "ial", "ation", "ition", "ution"];
const NATIVE = ["ing", "ed", "er", "est", "able"];
const NO_TEMPLATE: TemplateWeights = { bare: 0, prefixed: 0, suffixed: 0, both: 0 };

const morphology: MorphologyConfig = { prefixes: [], suffixes: [], templateWeights: NO_TEMPLATE, ...englishConfig.morphology };
const named = (affixes: readonly Affix[], ...written: string[]) => affixes.filter((affix) => written.includes(affix.written));

/** English in which every word has this template, without the choice of template by root length. */
const always = (template: MorphologyTemplate, changes: Partial<MorphologyConfig> = {}): LanguageConfig => ({
  ...englishConfig,
  morphology: { ...morphology, templateWeightsByRootSyllables: undefined, templateWeights: { ...NO_TEMPLATE, [template]: 1 }, ...changes },
});
const sample = (config: LanguageConfig, count: number, firstSeed = 0) => {
  const { generateWord } = createGenerator(config);
  return Array.from({ length: count }, (_, i) => generateWord({ seed: firstSeed + i, trace: true }));
};

const suffixOf = ({ trace }: Word) => trace?.morphology?.suffix ?? "";
const redrawsOf = ({ trace }: Word) => trace?.morphology?.hostRedraws ?? [];
const repairsOf = ({ trace }: Word, rule: string) => trace?.repairs.filter((repair) => repair.rule === rule) ?? [];
/** The root's syllables as its affixes left them in the dictionary form. */
const joinedRoot = ({ lexical }: Word) => lexical?.syllables.slice(lexical.rootSyllableStart, lexical.rootSyllableStart + lexical.root.length) ?? [];
const suffixSounds = ({ lexical }: Word) => writeSounds(lexical?.syllables.slice(lexical.rootSyllableStart + lexical.root.length) ?? []);
const endsOpen = ({ lexical }: Word) => lexical?.root.slice(-1).some(({ nucleus, coda }) => !coda.length && nucleus[0].sound !== "ɚ") ?? false;

describe("default English", () => {
  const words = generateWords(1000, { seed: 42, trace: true });

  it("gives affixes to roughly half of its words", () => {
    const affixed = words.filter(({ trace }) => trace?.morphology?.template !== "bare").length;
    expect(affixed).toBeGreaterThan(420);
    expect(affixed).toBeLessThan(600);
  });

  it("writes every word, and almost never with one letter", () => {
    const lengths = words.map(({ written }) => written.clean.length);
    expect(Math.min(...lengths)).toBeGreaterThan(0);
    // "a" and "i" are words, but about one word in 1,000 at most.
    expect(lengths.filter((length) => length === 1).length).toBeLessThanOrEqual(1);
  });

  // The n-gram gates no longer hold ia to a minimum, because suffixes write most of it (#491).
  it("writes ia inside roots, not only where a suffix joins", () => {
    findExample(({ written }) => written.clean.includes("ia"), { property: "ia in a root with no affix", limit: 2_000, options: { morphology: false } });
  });

  it("gives some words two suffixes", () => {
    findExample(({ trace }) => trace?.morphology?.secondSuffix !== undefined, { property: "a word with two suffixes", limit: 200 });
  });
});

describe("words with a prefix and a suffix", () => {
  // Default words seldom show what can happen where an affix joins, so use five suffixes that do.
  const suffixes = named(morphology.suffixes, "ity", "al", "ize", "ing", "s").map((suffix) => ({ ...suffix, frequency: 1 }));

  it("are the same with and without a trace, whatever happens where an affix joins", () => {
    const config = always("both", { suffixes, fittedSuffixes: undefined });
    const { generateWord } = createGenerator(config);
    const words = sample(config, 150);
    expect(words.map((word) => ({ ...word, trace: undefined }))).toEqual(Array.from(words.keys(), (seed) => generateWord({ seed })));
    for (const happens of [
      (word: Word) => redrawsOf(word).length, ({ trace }: Word) => trace?.morphology?.secondSuffix,
      (word: Word) => repairsOf(word, "repairAffixBoundaryNucleus").length,
    ]) expect(words.filter(happens).length).toBeGreaterThan(0);
  });

  it("are spelled by their traced parts", () => {
    for (const { trace, written } of sample(always("both"), 600)) {
      const { parts = [], prefix, suffix } = trace?.morphology ?? {};
      expect(parts.map(({ text }) => text).join("")).toBe(written.clean);
      expect(parts.map(({ role }) => role).slice(0, 3)).toEqual(["prefix", "root", "suffix"]);
      expect([prefix, suffix]).not.toContain(undefined);
    }
  });
});

describe("the affixes a root can host", () => {
  const pool = always("suffixed", { suffixes: named(morphology.suffixes, ...LATIN, ...NATIVE) });

  it("leave Latin suffixes off open roots over 1,500 words", () => {
    const words = sample(pool, 1_500, 462_000_000);
    const open = words.filter(endsOpen);
    expect(open.filter((word) => LATIN.includes(suffixOf(word))).map(({ written }) => written.clean)).toEqual([]);
    expect(new Set(open.map(suffixOf))).toEqual(new Set(NATIVE));
    expect(words.filter((word) => LATIN.includes(suffixOf(word)) && joinedRoot(word).at(-1)?.coda.length === 0).length).toBeGreaterThan(0);
  });

  it("are chosen before the root is fitted with a suffix by its ending", () => {
    const { word } = findExample((candidate) => redrawsOf(candidate).some(({ planned }) => LATIN.includes(planned)),
      { property: "a Latin suffix redrawn on an open root", limit: 2_000, firstSeed: 462_100_000 });
    const [{ selected, compatibleCount }] = redrawsOf(word);
    expect(compatibleCount).toBe(11);
    expect(word.trace?.morphology?.suffixChoice).toMatchObject({ planned: selected, selected: suffixOf(word) });
    expect(LATIN).not.toContain(selected);
    expect(LATIN).not.toContain(suffixOf(word));
  });

  it("keep a prefix off a first syllable it does not fit", () => {
    const [un, ...others] = ["un", "re", "dis"].flatMap((written) => named(morphology.prefixes, written));
    const words = sample(always("prefixed", { prefixes: [{ ...un, hostCondition: [{ stress: ["unstressed"] }] }, ...others] }), 300, 462_410_000);
    const redrawn = words.flatMap(redrawsOf);
    expect(new Set(redrawn.map(({ planned, compatibleCount }) => `${planned} ${compatibleCount}`))).toEqual(new Set(["un 2"]));
    expect(new Set(redrawn.map(({ selected }) => selected))).toEqual(new Set(["re", "dis"]));
    // The prefix has a secondary stress of its own and leaves the root's alone.
    expect(words.filter((word) => word.trace?.morphology?.prefix === "un" && joinedRoot(word)[0].stress)).toEqual([]);
  });

  it("change no word whose affixes fit its root, and none without affixes", () => {
    // The fitted choice weighs every suffix the root can host, so turn it off on both sides.
    const plain = { ...englishConfig, morphology: { ...morphology, fittedSuffixes: undefined } };
    const free = (affixes: readonly Affix[]) => affixes.map((affix) => ({ ...affix, hostCondition: undefined }));
    const control = createGenerator({ ...plain, morphology: { ...plain.morphology, prefixes: free(morphology.prefixes), suffixes: free(morphology.suffixes) } });
    const fitting = sample(plain, 400, 462_700_000).flatMap((word, i) => redrawsOf(word).length ? [] : [{ word, seed: 462_700_000 + i }]);
    expect(fitting.map(({ word }) => word)).toEqual(fitting.map(({ seed }) => control.generateWord({ seed, trace: true })));
    expect(fitting.filter(({ word }) => LATIN.includes(suffixOf(word))).length).toBeGreaterThan(0);
    const { generateWord } = createGenerator(plain);
    for (let seed = 462_600_000; seed < 462_600_100; seed++) {
      expect(generateWord({ seed, morphology: false })).toEqual(control.generateWord({ seed, morphology: false }));
    }
  });
});

describe("English nominalizations (#462)", () => {
  const family = morphology.suffixes.filter(({ hostGroup }) => hostGroup === "nominalization");
  // Oversample the rare family. Keep an unrelated option for open hosts.
  const words = sample(always("suffixed", { suffixes: [...family, ...named(morphology.suffixes, "ing").map((ing) => ({ ...ing, frequency: 1 }))] }), 2000);
  const examples = (suffix: string) => words.filter((word) => suffixOf(word) === suffix);

  it("keep the family's measured weight and favor -ation among the linked forms", () => {
    expect(family.reduce((sum, { frequency }) => sum + frequency, 0)).toBeCloseTo(14 + 5);
    const [ation, ition, ution] = ["ation", "ition", "ution"].map((suffix) => examples(suffix).length);
    expect(ation / (ation + ition + ution)).toBeGreaterThan(0.84);
    expect(ation / (ation + ition + ution)).toBeLessThan(0.93);
  });

  it.each([["ation", "ˈeɪ.ʃən"], ["ition", "ˈɪ.ʃən"], ["ution", "ˈu.ʃən"]])("stress the linking vowel in -%s", (suffix, sounds) => {
    const linked = examples(suffix);
    expect(linked.length).toBeGreaterThan(0);
    for (const word of linked) {
      expect(word.written.clean.endsWith(suffix)).toBe(true);
      expect(suffixSounds(word)).toBe(sounds);
      expect(joinedRoot(word).at(-1)?.stress).toBeUndefined();
      expect(word.pronunciation).toContain(sounds.slice(0, -4));
    }
  });

  it.each([["tion", ["k", "p"], /[cp]tion$/], ["sion", ["l", "n"], /[ln]sion$/]] as const)("keep bare -%s on roots in %s", (suffix, hosts, spelling) => {
    const bare = examples(suffix);
    expect(new Set(bare.map((word) => joinedRoot(word).at(-1)?.coda.at(-1)?.sound))).toEqual(new Set(hosts));
    for (const word of bare) {
      expect(word.written.clean).toMatch(spelling);
      expect(joinedRoot(word).at(-1)?.stress).toBe("ˈ");
    }
  });

  it("prefer a relative that fits, and another suffix only when none does", () => {
    const redraws = words.flatMap(redrawsOf);
    expect(redraws.some(({ selected }) => selected === "ation")).toBe(true);
    expect(new Set(redraws.filter(({ selected }) => selected === "ing").map(({ compatibleCount }) => compatibleCount))).toEqual(new Set([1]));
  });
});

// A full vowel with secondary stress after an unstressed syllable (military, category), and "er" after a
// stressed one (binary, factory). A main stress further back moves into the root's last two (#477, #631).
describe.each([["ary", "ˌɛr.i:"], ["ory", "ˌɔr.i:"]])("-%s", (written, full) => {
  it.each(["suffixed", "both"] as const)("follows the stress of the root's final syllable on every %s word", (template) => {
    const words = sample(always(template, { suffixes: named(morphology.suffixes, written) }), 150);
    for (const word of words) {
      const stressed = joinedRoot(word).at(-1)?.stress !== undefined;
      expect({ word: word.written.clean, sounds: suffixSounds(word) }).toEqual({ word: word.written.clean, sounds: stressed ? "ɚ.i:" : full });
      expect(word.pronunciation.endsWith(stressed ? ".ɚ.i:" : full), word.pronunciation).toBe(true);
      expect(word.written.clean.endsWith(written), word.written.clean).toBe(true);
      // The main stress is never further back than in "military" (#631).
      expect(word.syllables.slice(-4).map(({ stress }) => stress), word.pronunciation).toContain("ˈ");
    }
    expect(new Set(words.map((word) => joinedRoot(word).at(-1)?.stress))).toEqual(new Set(["ˈ", "ˌ", undefined]));
  });
});

it("keeps the \"er\" of -ery in the spoken word (#477)", () => {
  for (const { written, syllables } of sample(always("suffixed", { suffixes: named(morphology.suffixes, "ery") }), 200)) {
    expect(written.clean.endsWith("ery")).toBe(true);
    expect(writeSounds(syllables.slice(-2))).toBe("ɚ.i:");
  }
});

it("shortens a vowel that stress repair put before -ity, as in vain and vanity", () => {
  const short: Readonly<Record<string, string>> = { "aɪ": "ɪ", "eɪ": "æ", "i:": "ɛ", "əʊ": "ɑ" };
  const words = sample(always("suffixed", { suffixes: named(morphology.suffixes, "ity"), secondSuffixes: undefined }), 1_000)
    .filter((word) => repairsOf(word, "repairFinalStressedNuclei").some(({ after }) => after in short) && joinedRoot(word).at(-1)?.coda.length);
  expect(words.length).toBeGreaterThan(0);
  for (const word of words) {
    const [repaired] = word.lexical?.root.at(-1)?.nucleus ?? [];
    expect(joinedRoot(word).at(-1)?.nucleus[0].sound, word.written.clean).toBe(short[repaired.sound]);
  }
});

describe("a second suffix", () => {
  const twice = (first: string, second: string) => always("suffixed", {
    fittedSuffixes: undefined, secondSuffixes: { [first]: { [second]: 1 } },
    suffixes: morphology.suffixes.map((affix) => ({ ...affix, frequency: Number(affix.written === first) })),
  });

  it.each([
    ["er", "s", /ers$/, /[zɚ]z$/],
    ["ize", "ed", /ized$/, /aɪzd$/],
    ["ity", "s", /ities$/, /i:z$/],
    ["ize", "s", /izes$/, /aɪz\.[ɪə]z$/],
    ["ly", "est", /liest$/, /li:\.[ɪə]st$/],
    ["ful", "ly", /fully$/, /fə\.li:$/],
    ["al", "ity", /ality$/, /ˈæl\.[ɪə]\.tʰ?i:$/],
  ])("joins -%s and -%s as English does", (first, second, spelling, sound) => {
    for (const { written, pronunciation, trace } of sample(twice(first, second), 200)) {
      expect(written.clean).toMatch(spelling);
      expect(pronunciation).toMatch(sound);
      expect(trace?.morphology).toMatchObject({ suffix: first, secondSuffix: second });
      expect(trace?.morphology?.parts?.map(({ text }) => text).join("")).toBe(written.clean);
    }
  });

  it("clears a secondary stress that \"er\" cannot have once -ity moves the main one", () => {
    const words = sample(twice("al", "ity"), 200).filter((word) => repairsOf(word, "clearBannedSecondaryStress").length);
    expect(words.length).toBeGreaterThan(0);
    for (const { lexical, syllables } of words) {
      for (const form of [lexical?.syllables ?? [], syllables]) {
        expect(form.filter(({ stress }) => stress === "ˈ")).toHaveLength(1);
        expect(form.filter(({ stress }) => stress === "ˌ").map(({ nucleus }) => nucleus[0].sound)).not.toContain("ɚ");
      }
    }
  });

  it("repairs a root vowel that it stresses, in the spelling too", () => {
    const none = { kind: "none" } as const;
    const generator = createGenerator({
      ...englishConfig,
      root: { engine: "phonotactics", stress: "first", generationWeights: englishConfig.root.generationWeights },
      morphology: {
        prefixes: [], templateWeights: { ...NO_TEMPLATE, suffixed: 1 }, secondSuffixes: { s: { ma: 1 } },
        suffixes: [
          { written: "s", sounds: { consonants: ["s"] }, frequency: 1, stressEffect: none },
          { written: "ma", sounds: [{ onset: ["m"], nucleus: ["ɑ"], coda: [] }], frequency: 0, stressEffect: { kind: "attract-preceding" } },
        ],
      },
    });
    const { word } = findExample((candidate) => repairsOf(candidate, "repairFinalStressedNuclei").some(({ before }) => before === "ə"),
      { generator, property: "a weak vowel stressed by a second suffix", limit: 200, options: { syllableCount: 2 } });
    const [, second] = joinedRoot(word);
    expect(second.stress).toBe("ˈ");
    expect(second.nucleus[0].sound).not.toBe("ə");
    expect(word.lexical?.root[1].nucleus).toEqual(second.nucleus);
    expect(word.syllables[1].nucleus[0].sound).toBe(second.nucleus[0].sound);
  });
});
