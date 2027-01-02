import { describe, expect, it } from "vitest";
import { buildPhonology } from "../core/phonology.js";
import { createGenerator, englishConfig } from "../index.js";
import { cvLanguage } from "../test-support/cv-language.js";
import type { Phoneme, Word } from "../types.js";
import type { BoundaryRule, LanguageConfig, MorphologyConfig, PhonotacticRootConfig, PronunciationConfig, RootRules, Weights } from "./language.js";

/** What each option of a language does to its words. */

const morphology: MorphologyConfig = { prefixes: [], suffixes: [], templateWeights: { bare: 1, suffixed: 0, prefixed: 0, both: 0 }, ...englishConfig.morphology };
/** English roots, as they are and drawn from the sounds and the rules alone. */
const roots = { ...englishConfig, morphology: undefined };
const ruled = {
  ...roots, root: { engine: "phonotactics", stress: "first", generationWeights: englishConfig.root.generationWeights },
} satisfies LanguageConfig;

const phonology = (changes: Partial<LanguageConfig["phonology"]>, config: LanguageConfig = ruled): LanguageConfig =>
  ({ ...config, phonology: { ...config.phonology, ...changes } });
const root = (changes: Partial<RootRules & PhonotacticRootConfig>): LanguageConfig => ({ ...ruled, root: { ...ruled.root, ...changes } });
const spoken = (pronunciation: PronunciationConfig): LanguageConfig => ({ ...roots, pronunciation });
const affixed = (changes: Partial<MorphologyConfig>): LanguageConfig =>
  ({ ...englishConfig, morphology: { ...morphology, templateWeightsByRootSyllables: undefined, ...changes } });
const lengths = (phonemes: number, syllables: number, config: LanguageConfig): LanguageConfig => ({ ...config, rootLengths: { [phonemes]: { [syllables]: 1 } } });

const { phonemes, clusterLimits, boundaryRules = [], codaConstraints, checkedVowels = [], stressBans, sonority } = englishConfig.phonology;
const { generationWeights } = englishConfig.root;
const vowels = phonemes.filter(({ nucleus }) => nucleus !== undefined).map(({ sound }) => sound);
const textOf = (sounds: readonly Phoneme[]) => sounds.map(({ sound }) => sound).join(" ");
const rootOf = ({ lexical }: Word) => (lexical?.root ?? []).map(({ onset, nucleus, coda, stress }) =>
  ({ onset: textOf(onset), vowel: textOf(nucleus), coda: textOf(coda), stress }));
const last = (word: Word) => rootOf(word).slice(-1);
const stress = (word: Word) => rootOf(word).map((syllable) => syllable.stress ?? "-").join("");
/** Each coda with the onset after it. */
const joins = (word: Word) => rootOf(word).slice(1).map(({ onset }, i) => ({ coda: rootOf(word)[i].coda, onset, vowel: rootOf(word)[i].vowel }));
const clustersIn = (part: "onset" | "coda", ...clusters: string[]) => (word: Word) =>
  rootOf(word).every((syllable) => !syllable[part].includes(" ") || clusters.includes(syllable[part]));
const puffs = ({ syllables }: Word) => syllables.flatMap(({ onset }) => /^[ptk]( |$)/.test(textOf(onset)) ? [onset[0].aspirated ?? false] : []);

/** Roots with one vowel, which no dictionary root has. */
const rare = phonology({ phonemes: phonemes.filter(({ sound }) => sound === "ɜ" || !vowels.includes(sound)) });
const unlisted = { ...clusterLimits, attestedOnsets: undefined };
const ONE: Weights<number> = [[1, 1]];
const touching = { ...generationWeights, onsetLength: { ...generationWeights.onsetLength, followingNucleus: [[0, 1]] as const } };
const reduce = (own: { finalProbability?: number; keepBefore?: string[] } = {}): PronunciationConfig => ({
  vowelReduction: { rules: [{ source: "ɪ", target: "ə", probability: 100, ...own }], positionalModifiers: { wordInitial: 1, wordMedial: 1, wordFinal: 0 } },
});
/** What the unstressed "ih" sounds of a longer word became, where `where` holds. */
const weakI = ({ lexical, syllables }: Word, where: (i: number, count: number, coda: string) => boolean) =>
  (lexical?.syllables ?? []).flatMap(({ nucleus, coda, stress: level }, i, { length }) =>
    length > 1 && !level && textOf(nucleus) === "ɪ" && where(i, length, textOf(coda.slice(0, 1))) ? [textOf(syllables[i].nucleus)] : []);

/** `holds` is true of every word once the option is set, and not before. */
it.each<[option: string, before: LanguageConfig, after: LanguageConfig, holds: (word: Word) => boolean]>([
  ["rootLengths sets how many sounds and syllables roots have", roots, lengths(7, 2, roots), (word) => rootOf(word).length === 2
    && rootOf(word).flatMap(({ onset, vowel, coda }) => `${onset} ${vowel} ${coda}`.match(/\S+/g)).length === 7],

  ["phonemes are all the sounds there are", ruled, phonology({ phonemes: phonemes.filter(({ sound }) => sound !== "n") }),
    (word) => !word.pronunciation.includes("n")],
  ["maxOnset limits the sounds that open a syllable", ruled, phonology({ clusterLimits: { ...clusterLimits, maxOnset: 1 } }), clustersIn("onset")],
  ["maxCoda limits the sounds that close one", ruled, phonology({ clusterLimits: { ...clusterLimits, maxCoda: 1 } }), clustersIn("coda")],
  ["attestedOnsets lists every onset of two sounds or more", ruled,
    phonology({ clusterLimits: { ...clusterLimits, attestedOnsets: [["s", "t"]] } }), clustersIn("onset", "s t")],
  ["attestedCodas lists every coda of two sounds or more", ruled,
    phonology({ clusterLimits: { ...clusterLimits, attestedCodas: [["n", "t"]] } }), clustersIn("coda", "n t")],
  ["sonority orders the onsets that no list names", phonology({ clusterLimits: unlisted, sonority: undefined }),
    phonology({ clusterLimits: unlisted }), (word) => rootOf(word).every(({ onset }) => !/^[lrwj] [ptkbdg]/.test(onset))],
  ["sonority.exempt lets a sound break that order", phonology({ clusterLimits: unlisted }),
    phonology({ clusterLimits: unlisted, sonority: sonority && { ...sonority, exempt: [] } }),
    (word) => rootOf(word).every(({ onset }) => !/^s [ptk]/.test(onset))],
  ["boundaryRules ban a coda sound before an onset sound", roots,
    phonology({ boundaryRules: [...boundaryRules, { mode: "ban", coda: { sounds: ["n"] }, onset: { sounds: ["t"] } }] }, roots),
    (word) => joins(word).every(({ coda, onset }) => !coda.endsWith("n") || onset.split(" ")[0] !== "t")],
  ["allowedFinal lists the sounds that end a root", ruled, phonology({ codaConstraints: { ...codaConstraints, allowedFinal: ["n"] } }),
    (word) => last(word).every(({ coda }) => /^$|n$/.test(coda))],
  ["checkedVowels never end a root", ruled, phonology({ checkedVowels: [...checkedVowels, "i:"] }),
    (word) => last(word).every(({ vowel, coda }) => coda || vowel !== "i:")],
  ["bannedWordFinalCodas end no root", ruled, phonology({ bannedWordFinalCodas: [["n", "t"]] }), (word) => last(word).every(({ coda }) => !coda.endsWith("n t"))],
  ["medialOnsetDrops take an onset away after an open vowel", roots, phonology({ medialOnsetDrops: [{ onset: "t", afterOpen: vowels }] }, roots),
    (word) => joins(word).every(({ coda, onset }) => coda || onset !== "t")],
  ["primaryBan keeps the main stress off a vowel", ruled, phonology({ stressBans: { primaryBan: ["ə", "i:"] } }),
    (word) => rootOf(word).every((syllable) => syllable.stress !== "ˈ" || syllable.vowel !== "i:")],
  ["secondaryBan keeps the lesser stress off one", roots, phonology({ stressBans: { ...stressBans, secondaryBan: vowels } }, roots),
    (word) => !stress(word).includes("ˌ")],

  ["stress can fall on the first syllable", root({ stress: "last" }), root({ stress: "first" }), (word) => /^ˈ-*$/.test(stress(word))],
  ["stress can fall on the last syllable", ruled, root({ stress: "last" }), (word) => /^-*ˈ$/.test(stress(word))],
  ["stress can fall on the last syllable but one", ruled, root({ stress: "penultimate" }), (word) => /^ˈ$|^-*ˈ-$/.test(stress(word))],
  ["stress can fall on no syllable", ruled, root({ stress: "none" }), (word) => /^-+$/.test(stress(word))],
  ["vowelHarmony never mixes two groups of vowels", ruled, root({ vowelHarmony: { groups: [["ɪ", "i:"], ["æ", "ɑ"]] } }),
    (word) => [["ɪ", "i:"], ["æ", "ɑ"]].some((group) => rootOf(word).every(({ vowel }) => !group.includes(vowel)))],
  ["postVowelGlideMultiplier weighs w and y after a vowel", ruled, root({ postVowelGlideMultiplier: 0 }),
    (word) => joins(word).every(({ coda, onset }) => coda || !/^[wj]/.test(onset))],
  ["generationWeights set the length of onsets", ruled,
    root({ generationWeights: { ...generationWeights, onsetLength: { monosyllabic: ONE, followingNucleus: ONE, default: ONE } } }),
    (word) => rootOf(word).every(({ onset }) => /^\S+$/.test(onset))],
  ["generationWeights set the length of codas", ruled,
    root({ generationWeights: { ...generationWeights, codaLength: cvLanguage().root.generationWeights.codaLength } }),
    (word) => rootOf(word).every(({ coda }) => !coda)],
  ["fallbackBridgeOnsets go between two vowels", root({ generationWeights: touching }),
    root({ generationWeights: touching, hiatusPolicy: { planGuardProbability: 0, fallbackBridgeOnsets: [["m", 1]] } }),
    (word) => joins(word).every(({ coda, onset }) => coda || onset)],
  ["rootRepetition holds back a third identical vowel", lengths(6, 3, ruled),
    lengths(6, 3, root({ rootRepetition: { tripleNucleusMultiplier: 0, matchingCodaMultiplier: 1, matchingCodaOverrides: {}, preserveCodaInitials: [] } })),
    (word) => new Set(rootOf(word).map(({ vowel }) => vowel)).size > 1],
  ["rootRepetition holds back a coda that starts like its onset ends", ruled,
    root({ rootRepetition: { tripleNucleusMultiplier: 1, matchingCodaMultiplier: 0, matchingCodaOverrides: {}, preserveCodaInitials: [] } }),
    (word) => rootOf(word).every(({ onset, coda }) => !coda || onset.split(" ").at(-1) !== coda.split(" ")[0])],

  ["aspiration puffs air after p, t and k", spoken({}),
    spoken({ aspiration: { afterS: 100, wordInitial: 100, stressed: 100, postStressed: 100, otherwise: 100 } }), (word) => !puffs(word).includes(false)],
  ["aspiration has a chance for each place", spoken({ aspiration: { afterS: 0, wordInitial: 100, stressed: 0, postStressed: 0, otherwise: 0 } }),
    spoken({ aspiration: { afterS: 0, wordInitial: 0, stressed: 100, postStressed: 0, otherwise: 0 } }), ({ syllables: [{ onset }] }) => !onset[0]?.aspirated],
  ["vowelReduction weakens unstressed vowels", spoken({}), spoken(reduce()), (word) => !weakI(word, (i, count) => i < count - 1).includes("ɪ")],
  ["vowelReduction has a modifier for each place", spoken(reduce({ finalProbability: 100 })), spoken(reduce()),
    (word) => !weakI(word, (i, count) => i === count - 1).includes("ə")],
  ["vowelReduction has its own chance in the last syllable", spoken(reduce()), spoken(reduce({ finalProbability: 100 })),
    (word) => !weakI(word, (i, count) => i === count - 1).includes("ɪ")],
  ["vowelReduction keeps a vowel before the sounds it lists", spoken(reduce({ finalProbability: 100 })),
    spoken(reduce({ finalProbability: 100, keepBefore: ["k"] })), (word) => !weakI(word, (_i, _count, coda) => coda === "k").includes("ə")],
  ["prevocalicOnly drops a closing sound that no vowel follows", spoken({}), spoken({ prevocalicOnly: ["n"] }),
    ({ syllables }) => syllables.every(({ coda }, i) => !textOf(coda).includes("n") || (textOf(coda).endsWith("n") && syllables[i + 1]?.onset.length === 0))],

  ["a language without spelling has no written words", roots, { ...roots, spelling: undefined }, ({ written }) => written.clean === "" && written.hyphenated === ""],
  ["fallbackSpellings spell a sound that no dictionary root has", rare, { ...rare, spelling: { ...englishConfig.spelling, fallbackSpellings: { "ɜ": "ir" } } },
    ({ written }) => written.clean.includes("ir")],

  ["templateWeights choose which words get affixes", affixed({}), affixed({ templateWeights: { bare: 0, prefixed: 1, suffixed: 0, both: 0 } }),
    (word) => word.trace?.morphology?.template === "prefixed"],
  ["templateWeightsByRootSyllables replace them for some roots", affixed({}),
    affixed({ templateWeightsByRootSyllables: { 1: { bare: 0, prefixed: 0, suffixed: 0, both: 1 } } }),
    (word) => rootOf(word).length > 1 || word.trace?.morphology?.template === "both"],
  ["frequency sets how common an affix is", affixed({}),
    affixed({ prefixes: morphology.prefixes.map((affix) => ({ ...affix, frequency: Number(affix.written === "un") })) }),
    ({ trace }) => ["un", undefined].includes(trace?.morphology?.prefix)],
])("%s", (_option, before, after, holds) => {
  const words = (config: LanguageConfig) => createGenerator(config).generateWords(200, { seed: 1, trace: true });
  expect(words(after).filter((word) => !holds(word)).map(({ written, pronunciation }) => `${written.clean} /${pronunciation}/`)).toEqual([]);
  expect(words(before).every(holds)).toBe(false);
});

it("counts English templates at every root length together where a length has none of its own", () => {
  const counted = Object.values(morphology.templateWeightsByRootSyllables ?? {});
  expect(counted).toHaveLength(8);
  for (const name of ["bare", "suffixed", "prefixed", "both"] as const) {
    expect(morphology.templateWeights[name]).toBe(counted.reduce((total, weights) => total + weights[name], 0));
  }
});

describe("boundary rules", () => {
  const banned = (rules: readonly BoundaryRule[], extra: Phoneme[] = []) =>
    buildPhonology({ root: cvLanguage().root, phonology: { phonemes: [...phonemes, ...extra], clusterLimits, boundaryRules: rules } }).bannedJoins;
  const sounds = (...names: string[]) => ({ sounds: names });
  const ban = (rule: Partial<BoundaryRule>): BoundaryRule => ({ mode: "ban", coda: sounds("m", "n"), onset: sounds("b", "p"), ...rule });

  it.each<[string, BoundaryRule[], string[]]>([
    ["ban every pair", [ban({})], ["m|b", "m|p", "n|b", "n|p"]],
    ["only from the same place", [ban({ relation: { place: "same" } })], ["m|b", "m|p"]],
    ["or from another", [ban({ relation: { place: "different" } })], ["n|b", "n|p"]],
    ["only with the same voice", [ban({ relation: { voiced: "same" } })], ["m|b", "n|b"]],
    ["but not the exceptions", [ban({ except: [["m", "b"]] })], ["m|p", "n|b", "n|p"]],
    ["unless another rule bans them", [ban({ onset: sounds("b") }), ban({ except: [["m", "b"]] })], ["m|b", "m|p", "n|b", "n|p"]],
    ["nothing for an empty list", [ban({ coda: sounds() })], []],
  ])("%s", (_rule, rules, expected) => {
    expect([...banned(rules)].sort()).toEqual(expected);
  });

  it("can allow only some onsets, whatever other sounds the language has", () => {
    const stop = (sound: string, placeOfArticulation: Phoneme["placeOfArticulation"]): Phoneme =>
      ({ sound, placeOfArticulation, mannerOfArticulation: "stop", voiced: false, onset: 10, startWord: 1, midWord: 1, endWord: 1 });
    const joinsOfNg = [...banned(boundaryRules, [stop("c", "palatal"), stop("q", "velar")])].filter((pair) => pair.startsWith("ŋ|"));
    expect(joinsOfNg).toContain("ŋ|c");
    expect(joinsOfNg).not.toContain("ŋ|q");
  });

  it("ban the joins that English roots never have, and no others that they do", () => {
    const pairs = (list: string) => list.split(" ").flatMap((entry) => {
      const [coda, onsets] = entry.split("|");
      return onsets.split(",").map((onset) => `${coda}|${onset}`);
    });
    const english = banned(boundaryRules);
    const never = "ŋ|p,b,t,d,f,v,θ,ð,s,z,ʃ,ʒ,tʃ,dʒ,m,n,l,r,j,w,h ʒ|p,b,t,d,k,g ð|p,b,t,d,k,g p|b,z,dʒ b|p t|d,z,v d|t k|g,tʃ,v g|k,v m|k,g,dʒ "
      + "z|ʃ,dʒ,p,t,k ʃ|h θ|d v|ʃ n|ð l|ʒ";
    const found = "n|v,z,dʒ l|v,dʒ m|z b|v,z,dʒ,s d|v,z,dʒ,s g|z s|b,d,g,p,t,k";
    expect(pairs(never).filter((pair) => !english.has(pair))).toEqual([]);
    expect(pairs(found).filter((pair) => english.has(pair))).toEqual([]);
  });
});
