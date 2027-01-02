import { describe, expect, it } from "vitest";
import type { AspirationChances, LanguageConfig, PronunciationConfig, VowelReductionRule } from "../config/language.js";
import { createGenerator, englishConfig, generateWords } from "../index.js";
import { readSounds } from "../test-support/sounds.js";
import type { Word } from "../types.js";
import { renderPronunciation } from "../utils/pronunciation.js";
import { buildPhonology } from "./phonology.js";
import { pronounce } from "./pronounce.js";
import type { WordTrace } from "./trace.js";

const phonology = buildPhonology(englishConfig);

/** Say a word. Its root is the whole word, or its first `rootLength` syllables. */
function spoken(sounds: string, config: PronunciationConfig, { roll = 0, rootLength, trace }: { roll?: number; rootLength?: number; trace?: WordTrace } = {}) {
  const syllables = readSounds(englishConfig, sounds);
  const lexical = { syllables, root: syllables.slice(0, rootLength), rootSyllableStart: 0 };
  pronounce(syllables, lexical, config, phonology, { rand: () => roll, trace });
  return syllables;
}
const say = (...args: Parameters<typeof spoken>) => renderPronunciation(spoken(...args));

describe("weak vowels", () => {
  const reduction = (rule: Partial<VowelReductionRule> = {}, positionalModifiers = { wordInitial: 1, wordMedial: 1, wordFinal: 1 }): PronunciationConfig =>
    ({ vowelReduction: { rules: [{ source: "ʌ", target: "ə", probability: 100, ...rule }], positionalModifiers } });

  it.each<[string, string, string, Partial<VowelReductionRule>?]>([
    ["an unstressed vowel, not a stressed one", "ˈkʌ.tʌ.ˌkʌ", "ˈkʌ.təˌkʌ"],
    ["nothing in a word of one syllable", "kʌt", "kʌt"],
    ["no vowel without a rule", "ˈkʌ.taɪ", "ˈkʌ.taɪ"],
    ["no long vowel inside a word", "ˈkʌ.ti:.kʌ", "ˈkʌ.ti:.kʌ", { source: "i:", finalProbability: 100 }],
    ["a long vowel at the end with a chance of its own", "ˈkʌ.ti:", "ˈkʌ.tə", { source: "i:", finalProbability: 100 }],
    ["no long vowel at the end without one", "ˈkʌ.ti:", "ˈkʌ.ti:", { source: "i:" }],
    ["no vowel right before a sound that keeps it full", "ˈkʌ.tɪŋz", "ˈkʌ.tɪŋz", { source: "ɪ", keepBefore: ["ŋ", "k"] }],
    ["a vowel with that sound later on", "ˈkʌ.tɪzk", "ˈkʌ.təzk", { source: "ɪ", keepBefore: ["ŋ", "k"] }],
    ["a vowel with that sound in the next syllable", "ˈkʌ.tɪ.kɑ", "ˈkʌ.tə.kɑ", { source: "ɪ", keepBefore: ["ŋ", "k"] }],
  ])("replace %s: /%s/", (_, sounds, expected, rule) => {
    expect(say(sounds, reduction(rule))).toBe(expected);
  });

  it("depend on their place in the word, and on a chance for the last syllable of the word or its root", () => {
    const places = { wordInitial: 0.7, wordMedial: 1, wordFinal: 0.65 };
    const weak = (roll: number, rule: Partial<VowelReductionRule> = {}) => say("kʌ.ˈtɑ.kʌ.tʌ", reduction({ probability: 50, ...rule }, places), { roll, rootLength: 3 });
    expect([0.32, 0.34, 0.49, 0.51].map((roll) => weak(roll))).toEqual(["kəˈtɑ.kə.tə", "kəˈtɑ.kə.tʌ", "kʌˈtɑ.kə.tʌ", "kʌˈtɑ.kʌ.tʌ"]);
    expect(weak(0.51, { finalProbability: 60 })).toBe("kʌˈtɑ.kə.tə");
  });

  it("seldom make the same vowel three times running inside a root", () => {
    const triple = (roll: number, rootLength: number) => say("ˈkɑ.tə.nə.kʌ", reduction(), { roll, rootLength });
    expect([triple(0.19, 4), triple(0.21, 4), triple(0.21, 3)]).toEqual(["ˈkɑ.tə.nə.kə", "ˈkɑ.tə.nə.kʌ", "ˈkɑ.tə.nə.kə"]);
  });

  it("are the config's own phonemes, marked as reduced", () => {
    expect(spoken("ˈkʌ.tʌ", reduction())[1].nucleus).toEqual([{ ...phonology.phonemeBySound.get("ə"), reduced: true }]);
  });
});

describe("a puff of air", () => {
  const never: AspirationChances = { afterS: 0, wordInitial: 0, stressed: 0, postStressed: 0, otherwise: 0 };

  it.each<[keyof AspirationChances, string, string]>([
    ["wordInitial", "ˈpɑt", "pʰɑt"], ["stressed", "kɑ.ˈtɑ", "kɑˈtʰɑ"], ["stressed", "kɑ.ˌtɑ", "kɑˌtʰɑ"], ["postStressed", "ˈkɑ.tɑ", "ˈkɑ.tʰɑ"],
    ["otherwise", "ˈkɑ.mɑ.tɑ", "ˈkɑ.mɑ.tʰɑ"], ["afterS", "mɑs.ˈtɑ", "mɑsˈtʰɑ"],
  ])("follows the %s chance in /%s/, and no other", (place, sounds, expected) => {
    expect(say(sounds, { aspiration: { ...never, [place]: 100 } })).toBe(expected);
    const others = { afterS: 100, wordInitial: 100, stressed: 100, postStressed: 100, otherwise: 100, [place]: 0 };
    expect(say(sounds, { aspiration: others })).not.toContain(expected);
  });

  it("only follows a voiceless stop that opens its syllable", () => {
    const always = { afterS: 100, wordInitial: 100, stressed: 100, postStressed: 100, otherwise: 100 };
    expect(["ˈbɑ", "ˈstɑ", "ˈfɑ", "ˈɑt", "ˈplɑ"].map((sounds) => say(sounds, { aspiration: always }))).toEqual(["bɑ", "stɑ", "fɑ", "ɑt", "pʰlɑ"]);
  });

  it("is in the trace, whether it applied or not", () => {
    const trace: WordTrace = { syllableCount: 2, targetPhonemeCount: 4, syllablePlans: [], structural: [], stages: [], graphemeSelections: [], repairs: [] };
    spoken("ˈpɑ.tɑ", { aspiration: { ...never, wordInitial: 80 } }, { roll: 0.5, trace });
    expect(trace.structural).toEqual([
      { event: "aspirationDecision", rule: "wordInitial", phoneme: "p", probability: 80, applied: true, syllableIndex: 0 },
      { event: "aspirationDecision", rule: "postStressed", phoneme: "t", probability: 0, applied: false, syllableIndex: 1 },
    ]);
  });

  it("is a flag on the sound, which the pronunciation writes as ʰ", () => {
    for (const { syllables, pronunciation } of generateWords(1_000, { seed: 1 })) {
      const sounds = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
      expect(sounds.filter(({ sound }) => sound.includes("ʰ"))).toEqual([]);
      expect(pronunciation.split("ʰ")).toHaveLength(1 + sounds.filter(({ aspirated }) => aspirated).length);
    }
  });
});

describe("sounds spoken only before a vowel", () => {
  it.each([["ˈkɑr", "kɑ"], ["ˈkɑrt", "kɑt"], ["ˈkɑr.tə", "ˈkɑ.tə"], ["ˈstɑr.ɪŋ", "ˈstɑr.ɪŋ"], ["ˈkɑrt.ɪn", "ˈkɑt.ɪn"], ["ˈrɛ.rɪd", "ˈrɛ.rɪd"]])("turn /%s/ into %s", (sounds, expected) => {
    expect(say(sounds, { prevocalicOnly: ["r"] })).toBe(expected);
  });

  it("are lost in nothing but speech", () => {
    const dropping = createGenerator({ ...englishConfig, pronunciation: { ...englishConfig.pronunciation, prevocalicOnly: ["r"] } }).generateWords(500, { seed: 1 });
    const keeping = generateWords(500, { seed: 1 });
    const rest = ({ lexical, written, syllables }: Word) => ({ lexical, written, count: syllables.length });
    expect(dropping.map(rest)).toEqual(keeping.map(rest));
    expect(dropping.map(({ pronunciation }) => pronunciation)).not.toEqual(keeping.map(({ pronunciation }) => pronunciation));
  });
});

describe("a root such as /ˈɪ.kɚ/ spelled with an e", () => {
  const config: LanguageConfig = { ...englishConfig, pronunciation: { ...englishConfig.pronunciation, stressedRootOpening: undefined } };
  const compare = (count: number, options: { morphology?: boolean; syllableCount?: number }, changed = englishConfig) => {
    const [after, before] = [changed, config].map((each) => createGenerator(each).generateWords(count, { seed: 1, trace: true, ...options }));
    return after.map((word, i) => ({ word, before: before[i], reread: word.trace?.repairs.some(({ rule }) => rule === "readStressedOpening") ?? false }));
  };
  const twoSyllables = compare(12_000, { morphology: false, syllableCount: 2 });
  const opensWithIk = ({ lexical }: Word) => {
    const [first, second] = lexical?.root ?? [];
    return !first.onset.length && first.nucleus[0].sound === "ɪ" && (first.coda.at(0) ?? second?.onset.at(0))?.sound === "k";
  };

  it("is read with the vowel of edge, and nothing else changes", () => {
    const reread = twoSyllables.filter((pair) => pair.reread);
    for (const { word, before } of reread) {
      expect(before.written.clean).toMatch(/^e/);
      expect(word.pronunciation).toBe(before.pronunciation.replace(/^ˈɪ/, "ˈɛ"));
      expect([word.written, word.trace?.selection]).toEqual([before.written, before.trace?.selection]);
      expect(word.trace?.repairs).toContainEqual({ rule: "readStressedOpening", before: "ɪ", after: "ɛ", detail: "e" });
    }
    const kinds = new Set(reread.map(({ word: { syllables: [first, second] } }) => `${first.coda.length ? "closed" : "open"} ${second.stress ?? "weak"}`));
    expect(kinds).toEqual(new Set(["open weak", "open ˌ", "closed weak", "closed ˌ"]));
  });

  it("has the vowel it is read with in its letters' trace", () => {
    const reread = twoSyllables.filter((pair) => pair.reread);
    expect(new Set(reread.map(({ word }) => word.trace?.graphemeSelections[0].phoneme))).toEqual(new Set(["ɛ"]));
  });

  it("keeps its sounds when it is weak, longer, affixed or spelled another way", () => {
    const others = [...twoSyllables, ...compare(2_000, { morphology: false, syllableCount: 3 }), ...compare(2_000, { syllableCount: 2 })].filter(({ reread, before }) => !reread && opensWithIk(before));
    for (const { word, before } of others) expect(word).toEqual(before);
    const has = (test: (word: Word, root: NonNullable<Word["lexical"]>["root"]) => boolean) => others.some(({ word }) => test(word, word.lexical?.root ?? []));
    const spelledE = ({ trace }: Word) => trace?.graphemeSelections[0].emitted === "e";
    expect({
      weak: has((word, root) => spelledE(word) && root.length === 2 && !root[0].stress),
      longer: has((word, root) => spelledE(word) && root.length > 2 && root[0].stress === "ˈ"),
      prefixed: has((word, root) => spelledE(word) && root.length === 2 && root[0].stress === "ˈ" && word.trace?.morphology?.prefix !== undefined),
      suffixed: has((word, root) => spelledE(word) && root.length === 2 && root[0].stress === "ˈ" && word.trace?.morphology?.template === "suffixed"),
      withI: has((word, root) => root.length === 2 && root[0].stress === "ˈ" && word.written.clean.startsWith("i")),
      // The new vowel would change these letters.
      withEcc: has((word, root) => root.length === 2 && root[0].stress === "ˈ" && word.written.clean.startsWith("ecc")),
    }).toEqual({ weak: true, longer: true, prefixed: true, suffixed: true, withI: true, withEcc: true });
  });

  it("keeps its vowel where the other one may not stand", () => {
    const { codaConstraints } = englishConfig.phonology;
    const bans = [...codaConstraints?.bannedNucleusCodaCombinations ?? [], { nucleus: ["ɛ"], coda: ["k"] }];
    const banned = { ...englishConfig, phonology: { ...englishConfig.phonology, codaConstraints: { ...codaConstraints, bannedNucleusCodaCombinations: bans } } };
    const reread = compare(6_000, { morphology: false, syllableCount: 2 }, banned).filter((pair) => pair.reread);
    expect(reread.length).toBeGreaterThan(0);
    expect(reread.filter(({ word }) => word.syllables[0].coda[0]?.sound === "k")).toEqual([]);
  });
});
