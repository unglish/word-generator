import { describe, expect, it } from "vitest";
import type { LanguageConfig } from "../../config/language.js";
import { phonemes } from "../../elements/phonemes.js";
import { createGenerator, englishConfig } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";
import { generateWord as generateLegacyWord, legacyEnglishConfig } from "../../test-support/legacy-english.js";
import { boostGraphemeForms } from "../../test-support/grapheme-weights.js";
import type { Syllable, Word } from "../../types.js";
import "../writers/builtin.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../writers/fitted-pair-trigram.js";
import { applyBoundaryTransformsDetailed } from "./attach.js";
import { readFinalE } from "./final-e.js";

/** A root-final c or g before its e that spells a sibilant or affricate (/s/ in notice, /dʒ/ in change). */
function softensFinalLetter(surface: string, word: Word): boolean {
  const manner = word.lexical?.root.at(-1)?.coda.at(-1)?.mannerOfArticulation;
  return /[cg]e$/.test(surface) && (manner === "sibilant" || manner === "affricate");
}

function generatorWithSuffix(suffix: string, config = englishConfig) {
  const morphology = englishConfig.morphology!;
  const suffixed = { bare: 0, prefixed: 0, suffixed: 100, both: 0 };
  return createGenerator({
    ...config,
    morphology: {
      ...morphology,
      suffixes: morphology.suffixes.filter(affix => affix.written === suffix),
      templateWeights: suffixed,
    },
  });
}

describe("final e at the root-suffix boundary", () => {
  it.each([
    { shape: "-Ce + -es /ɪz/ as -Ces", affix: "s", written: "es", phones: ["ɪ", "z"], ending: /[^aeiou]e$/, drop: 1, add: "es", limit: 150 },
    { shape: "-Ce + -s /s/ as -Ces", affix: "s", written: "s", phones: ["s"], ending: /[^aeiou]e$/, drop: 0, add: "s", limit: 100 },
    { shape: "-Cy + -es /z/ as -Cies", affix: "s", written: "es", phones: ["z"], ending: /[^aeiou]y$/, drop: 1, add: "ies", limit: 120 },
    { shape: "-Ce + -ist as -Cist", affix: "ist", written: "ist", phones: ["ɪ", "s", "t"], ending: /[^aeiou]e$/, drop: 1, add: "ist", limit: 50 },
    { shape: "-Ce + -ian as -Cian", affix: "ian", written: "ian", phones: ["i:", "ə", "n"], ending: /[^aeiou]e$/, drop: 1, add: "ian", limit: 50 },
    { shape: "-ee + -ing as -eeing", affix: "ing", written: "ing", phones: ["ɪ", "ŋ"], ending: /ee$/, drop: 0, add: "ing", limit: 1_000 },
    { shape: "-ue + -ing as -uing", affix: "ing", written: "ing", phones: ["ɪ", "ŋ"], ending: /ue$/, drop: 1, add: "ing", limit: 700 },
    { shape: "-ee + -ed as -eed", affix: "ed", written: "ed", phones: ["d"], ending: /ee$/, drop: 1, add: "ed", limit: 1_000 },
  ])("writes $shape", ({ affix, written, phones, ending, drop, add, limit }) => {
    const generator = generatorWithSuffix(affix);
    const { word, options } = findExample(candidate => {
      const resolved = candidate.trace?.morphology?.realization?.suffix?.resolved;
      return ending.test(candidate.trace?.baseSpelling?.surface ?? "")
        && resolved?.written === written && resolved.phonemes.join(" ") === phones.join(" ");
    }, { property: `a root matching ${ending} before -${written} /${phones.join(" ")}/`, limit, generator });
    const base = word.trace!.baseSpelling!.surface;
    expect(word.written.clean).toBe(base.slice(0, base.length - drop) + add);
    expect(generator.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it.each([
    { suffix: "ism", onsetLength: 1, phones: ["ɪ", "z", "ə", "m"] },
    { suffix: "ist", onsetLength: 0, phones: ["ɪ", "s", "t"] },
  ])("keeps the e in rhotic ure before -$suffix", ({ suffix, onsetLength, phones }) => {
    const generator = generatorWithSuffix(suffix, boostGraphemeForms(englishConfig, "ɚ", ["ure"], 50));
    const { word, options } = findExample(candidate => {
      const last = candidate.trace?.graphemeSelections.at(-1);
      return last?.position === "nucleus" && last.phoneme === "ɚ" && last.emitted === "ure"
        && candidate.trace?.baseSpelling?.surface.endsWith("ure") === true
        && candidate.lexical?.root.at(-1)?.onset.length === onsetLength;
    }, {
      property: `a final /ɚ/ spelled ure with an onset of length ${onsetLength}`,
      limit: 12_000,
      generator,
      options: { syllableCount: 2 },
    });
    const base = word.trace!.baseSpelling!.surface;
    expect(word.trace?.morphology?.realization?.suffix?.resolved).toMatchObject({ written: suffix, phonemes: phones });
    expect(word.written.clean).toBe(base + suffix);
    expect(generator.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it.each([
    { suffix: "ism", position: "coda", ending: /[^aeiou]e$/, phones: ["ɪ", "z", "ə", "m"] },
    { suffix: "ed", position: "nucleus", ending: /ie$/, phones: ["d"] },
    { suffix: "ial", position: "coda", ending: /[^aeiou]e$/, phones: ["i:", "ə", "l"] },
    { suffix: "ed", position: "coda", ending: /[^aeiou]e$/, phones: ["d"] },
    { suffix: "er", position: "nucleus", ending: /ue$/, phones: ["ɚ"] },
  ])("drops the redundant e before -$suffix on a $position-final root", ({ suffix, position, ending, phones }) => {
    // The orthography trace is legacy's.
    const generator = generatorWithSuffix(suffix, legacyEnglishConfig);
    const { word, options } = findExample(candidate => {
      const orthography = candidate.trace?.orthography;
      const resolved = candidate.trace?.morphology?.realization?.suffix?.resolved;
      return !!orthography && ending.test(orthography.surface)
        && orthography.graphemeUnits.at(-1)?.position === position
        && resolved?.written === suffix && resolved.phonemes.join(" ") === phones.join(" ");
    }, { property: `a ${position}-final root before -${suffix}`, limit: 3_000, generator });
    const base = word.trace!.baseSpelling!.surface;
    expect(word.trace?.morphology?.realization?.suffix?.resolved).toMatchObject({ written: suffix, phonemes: phones });
    expect(word.written.clean).toBe(base.slice(0, -1) + suffix);
    expect(generator.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it.each([5_000_000, 5_005_000, 5_010_000, 5_015_000])(
    "removes silent e before vowel suffixes across 5,000 seeds starting at %i",
    { timeout: 120_000 },
    (firstSeed) => {
      const checkedSuffixes = new Set<string>();
      const retained: { seed: number; root: string; suffix: string }[] = [];
      const softeningDropped: { seed: number; root: string; suffix: string }[] = [];
      for (let seed = firstSeed; seed < firstSeed + 5_000; seed++) {
        // The orthography trace is legacy's.
        const word = generateLegacyWord({ seed, trace: true });
        const orthography = word.trace?.orthography;
        const parts = word.trace?.morphology?.realization?.assembledParts;
        const root = parts?.find((part) => part.role === "root")?.text;
        const suffix = parts?.find((part) => part.role === "suffix")?.text;
        if (!orthography?.surface.endsWith("e") || !suffix || !/^[aeiou]/.test(suffix)) continue;
        const lastGrapheme = orthography.graphemeUnits.at(-1);
        if (lastGrapheme?.position !== "coda" || !root) continue;
        checkedSuffixes.add(suffix);
        // A softening e stays before a, o or u (changeable); every other silent e drops.
        const keepsSoftening = /^[aou]/.test(suffix) && softensFinalLetter(orthography.surface, word);
        if (keepsSoftening && !root.endsWith("e")) softeningDropped.push({ seed, root, suffix });
        if (!keepsSoftening && root.endsWith("e")) retained.push({ seed, root, suffix });
      }
      expect(checkedSuffixes.has("es")).toBe(true);
      expect(retained).toEqual([]);
      expect(softeningDropped).toEqual([]);
    },
  );
});

// #604 W5: the join reads the root's final e from its last letters and final
// syllable, so it drops only a silent e.

const phonemeBySound = new Map(phonemes.map((phoneme) => [phoneme.sound, phoneme]));

function syllable(onset: string[], nucleus: string, coda: string[] = [], stress?: "ˈ"): Syllable {
  const get = (sound: string) => phonemeBySound.get(sound)!;
  return { onset: onset.map(get), nucleus: [get(nucleus)], coda: coda.map(get), stress };
}

function joinSuffix(root: string, final: Syllable, suffix: string) {
  const affix = englishConfig.morphology!.suffixes.find((candidate) => candidate.written === suffix)!;
  return applyBoundaryTransformsDetailed(root, affix.boundaryTransforms!, final, suffix);
}

describe("the root's final e at a suffix join (#604 W5)", () => {
  it.each([
    { root: "make", final: syllable(["m"], "eɪ", ["k"]), role: "silent" },
    { root: "notice", final: syllable(["t"], "ɪ", ["s"]), role: "softening" },
    { root: "change", final: syllable(["tʃ"], "eɪ", ["n", "dʒ"]), role: "softening" },
    { root: "foce", final: syllable(["f"], "əʊ", ["k"]), role: "silent" },
    { root: "agree", final: syllable(["g", "r"], "i:"), role: "vowel" },
    { root: "dye", final: syllable(["d"], "aɪ"), role: "vowel" },
    { root: "subte", final: syllable(["t"], "eɪ"), role: "vowel" },
    { root: "lare", final: syllable(["r"], "eɪ"), role: "vowel" },
    { root: "cure", final: syllable(["k", "j"], "ɚ"), role: "silent" },
    { root: "awe", final: syllable([], "ɔ"), role: "silent" },
    { root: "centre", final: syllable(["t"], "ɚ"), role: "rhotic" },
    { root: "acre", final: syllable(["k"], "ɚ"), role: "vowel" },
    { root: "make", final: undefined, role: undefined },
    { root: "stop", final: syllable(["s", "t"], "ɑ", ["p"]), role: undefined },
  ])("reads the e of $root as $role", ({ root, final, role }) => {
    expect(readFinalE(root, final)).toBe(role);
  });

  it.each([
    { root: "make", final: syllable(["m"], "eɪ", ["k"], "ˈ"), suffix: "ing", joined: "mak", why: "a silent e drops" },
    { root: "change", final: syllable(["tʃ"], "eɪ", ["n", "dʒ"], "ˈ"), suffix: "able", joined: "change", why: "a softening e stays before a" },
    { root: "change", final: syllable(["tʃ"], "eɪ", ["n", "dʒ"], "ˈ"), suffix: "ous", joined: "change", why: "a softening e stays before o" },
    { root: "change", final: syllable(["tʃ"], "eɪ", ["n", "dʒ"], "ˈ"), suffix: "ing", joined: "chang", why: "a softening e drops before i" },
    { root: "notice", final: syllable(["t"], "ɪ", ["s"]), suffix: "ed", joined: "notic", why: "a softening e drops before e" },
    { root: "agree", final: syllable(["g", "r"], "i:", [], "ˈ"), suffix: "ed", joined: "agre", why: "a vowel's e merges with -ed" },
    { root: "free", final: syllable(["f", "r"], "i:", [], "ˈ"), suffix: "er", joined: "fre", why: "a vowel's e merges with -er" },
    { root: "die", final: syllable(["d"], "aɪ", [], "ˈ"), suffix: "ed", joined: "di", why: "ie merges with -ed" },
    { root: "agree", final: syllable(["g", "r"], "i:", [], "ˈ"), suffix: "ing", joined: "agree", why: "a vowel's e stays before -ing" },
    { root: "toe", final: syllable(["t"], "əʊ", [], "ˈ"), suffix: "ing", joined: "toe", why: "oe stays before -ing" },
    { root: "dye", final: syllable(["d"], "aɪ", [], "ˈ"), suffix: "ing", joined: "dye", why: "ye stays before -ing" },
    { root: "agree", final: syllable(["g", "r"], "i:", [], "ˈ"), suffix: "able", joined: "agree", why: "a vowel's e stays before -able" },
    { root: "frye", final: syllable(["f", "r"], "aɪ", [], "ˈ"), suffix: "ed", joined: "fri", why: "a merged ye takes y-to-i" },
    { root: "frye", final: syllable(["f", "r"], "aɪ", [], "ˈ"), suffix: "er", joined: "fri", why: "a merged ye takes y-to-i before -er" },
    { root: "cure", final: syllable(["k", "j"], "ɚ", [], "ˈ"), suffix: "ing", joined: "cur", why: "the e after ur is silent" },
    { root: "temre", final: syllable(["m"], "ɚ"), suffix: "est", joined: "temer", why: "rhotic re becomes er" },
    { root: "ampre", final: syllable(["p"], "ɚ"), suffix: "ing", joined: "amper", why: "rhotic re becomes er before -ing" },
    { root: "mabre", final: syllable(["b"], "ɚ", [], "ˈ"), suffix: "ing", joined: "maberr", why: "stressed /ɚ/ then doubles, as in deferring" },
    { root: "acre", final: syllable(["k"], "ɚ"), suffix: "ed", joined: "acr", why: "re after a hard c merges with -ed" },
    { root: "acre", final: syllable(["k"], "ɚ"), suffix: "ing", joined: "acre", why: "re after a hard c stays before -ing" },
  ])("$root + $suffix → $joined ($why)", ({ root, final, suffix, joined }) => {
    expect(joinSuffix(root, final, suffix).written).toBe(joined);
  });

  const writers: { writer: string; config: LanguageConfig }[] = [
    { writer: "legacy", config: legacyEnglishConfig },
    { writer: FITTED_PAIR_TRIGRAM_WRITER_ID, config: englishConfig },
  ];
  const rootLetters = (word: Word) => word.trace!.baseSpelling!.surface;
  const finalSyllable = (word: Word) => word.lexical!.root.at(-1)!;
  const rootPart = (word: Word) => word.trace!.morphology!.realization!.emittedParts.find((part) => part.role === "root")!.text;
  const finalSound = (word: Word) => {
    const last = finalSyllable(word);
    return (last.coda.at(-1) ?? last.nucleus.at(-1))!;
  };
  const isOpen = (word: Word) => finalSyllable(word).coda.length === 0;
  const cases = [
    {
      name: "a silent e after a consonant sound drops before -ing",
      suffix: "ing",
      witness: (word: Word) => /[b-df-hj-np-tv-z]e$/.test(rootLetters(word)) && !isOpen(word) && !/[cg]e$/.test(rootLetters(word)),
      joined: (root: string) => [root.slice(0, -1)],
      limit: 300,
    },
    {
      name: "a softening ge for /dʒ/ stays before -able",
      suffix: "able",
      witness: (word: Word) => /ge$/.test(rootLetters(word)) && finalSound(word).sound === "dʒ",
      joined: (root: string) => [root],
      limit: 1_000,
    },
    {
      name: "a softening ge for /dʒ/ drops before -ing",
      suffix: "ing",
      witness: (word: Word) => /ge$/.test(rootLetters(word)) && finalSound(word).sound === "dʒ",
      joined: (root: string) => [root.slice(0, -1)],
      limit: 1_000,
    },
    {
      name: "ee for /i:/ merges with -ed",
      suffix: "ed",
      witness: (word: Word) => /ee$/.test(rootLetters(word)) && isOpen(word) && finalSound(word).sound === "i:",
      joined: (root: string) => [root.slice(0, -1)],
      limit: 1_000,
    },
    {
      name: "ee for /i:/ stays before -ing",
      suffix: "ing",
      witness: (word: Word) => /ee$/.test(rootLetters(word)) && isOpen(word) && finalSound(word).sound === "i:",
      joined: (root: string) => [root],
      limit: 1_000,
    },
    {
      name: "rhotic re after a consonant letter becomes er before -ing",
      suffix: "ing",
      witness: (word: Word) => /[b-df-hj-np-tv-z]re$/.test(rootLetters(word)) && !/[cg]re$/.test(rootLetters(word))
        && isOpen(word) && finalSound(word).sound === "ɚ" && finalSyllable(word).onset.at(-1)?.sound !== "r",
      // A stressed /ɚ/ then doubles its r, as in deferring.
      joined: (root: string) => [`${root.slice(0, -2)}er`, `${root.slice(0, -2)}err`],
      options: { syllableCount: 2 },
      limit: 25_000,
    },
    {
      name: "consonant + ye for /aɪ/ merges with -ed and takes i",
      suffix: "ed",
      witness: (word: Word) => /[b-df-hj-np-tv-z]ye$/.test(rootLetters(word)) && isOpen(word) && finalSound(word).sound === "aɪ",
      joined: (root: string) => [`${root.slice(0, -2)}i`],
      // About 1 in 5,000 words with either pair table. The root-end keys (#604 W5) moved the trigram's first
      // witness from seed 2,756 to 4,574 without changing the rate.
      limit: 6_000,
    },
  ];

  describe.each(writers)("through the public API with the $writer writer", ({ config }) => {
    it.each(cases)("$name", ({ name, suffix, witness, joined, options: sampleOptions, limit }) => {
      const generator = generatorWithSuffix(suffix, config);
      const { word, options } = findExample(witness, { property: name, limit, generator, options: sampleOptions });
      expect(joined(rootLetters(word))).toContain(rootPart(word));
      expect(generator.generateWord({ ...options, trace: false }).written).toEqual(word.written);
    });
  });
});
