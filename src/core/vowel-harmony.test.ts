import { describe, expect, it } from "vitest";
import type { Affix, FixedStressRule, LanguageConfig, SoundRule } from "../config/language.js";
import { createGenerator } from "../index.js";
import { cvLanguage } from "../test-support/cv-language.js";
import type { Phoneme, Syllable, Word } from "../types.js";
import { WordHarmony } from "./vowel-harmony.js";

const back = ["a", "u"];
const front = ["æ", "y"];
const groups = [back, front];

interface Options {
  readonly suffixes?: readonly Affix[];
  /** A suffix that always follows the first one. */
  readonly second?: Affix;
  readonly prefix?: Affix;
  readonly stress?: FixedStressRule;
  /** Vowels that can't have the main stress. */
  readonly banned?: readonly string[];
  readonly checkedVowels?: readonly string[];
  readonly phonemes?: Readonly<Record<string, Partial<Phoneme>>>;
  readonly changes?: Partial<LanguageConfig>;
  readonly harmony?: boolean;
}

/** /m k/ with /a u/ against /æ y/. The vowels /i/ and /e/ go with either pair. */
function language({ suffixes, second, prefix, stress = "first", banned, checkedVowels, phonemes = {}, changes, harmony = true }: Options = {}): LanguageConfig {
  const config = cvLanguage(stress);
  const [m, k, a, u] = config.phonology.phonemes;
  const inventory = [m, k, a, u, { ...a, sound: "æ" }, { ...u, sound: "y" }, { ...u, sound: "i" }, { ...u, sound: "e" }];
  const bare = { bare: 1, suffixed: 0, prefixed: 0, both: 0 };
  return {
    ...config,
    phonology: {
      ...config.phonology, phonemes: inventory.map((phoneme) => ({ ...phoneme, ...phonemes[phoneme.sound] })), checkedVowels, stressBans: { primaryBan: banned },
    },
    root: { ...config.root, vowelHarmony: harmony ? { groups } : undefined },
    rootLengths: { 4: { 2: 1 }, 8: { 4: 1 } },
    spelling: { writer: "direct", mapping: { m: "m", k: "k", a: "a", u: "u", æ: "ä", y: "y", i: "i", e: "e" } },
    ...(suffixes && { morphology: {
      prefixes: prefix ? [prefix] : [], suffixes: [...suffixes, ...(second ? [{ ...second, frequency: 0 }] : [])],
      secondSuffixes: second && Object.fromEntries(suffixes.map(({ written }) => [written, { [second.written]: 1 }])),
      templateWeights: prefix ? { ...bare, bare: 0, both: 1 } : { ...bare, bare: 0, suffixed: 1 },
    } }),
    ...changes,
  };
}

const affix = (vowel: string, extra: Partial<Affix> = {}): Affix => ({
  written: `k${vowel}`, sounds: [{ onset: ["k"], nucleus: [vowel], coda: [] }], frequency: 1, stressEffect: { kind: "none" }, ...extra,
});
const attract = { stressEffect: { kind: "attract-preceding" } } as const;
const main = { stressEffect: { kind: "primary" } } as const;
const soundRule = (sounds: readonly string[], replaceSound: string): { soundRules: SoundRule[] } =>
  ({ soundRules: [{ name: "change", target: "nucleus", source: { sounds }, replaceSound, writtenMatch: /$^/, writtenReplace: "" }] });
const openVowel = (sources: readonly string[], sound: string) =>
  ({ openFinalNucleusReplacements: [{ sources, stress: ["primary", "secondary", "unstressed"], replacements: [[sound, 1]] }] } satisfies Partial<Affix>);

const vowels = (syllables: readonly Syllable[] = []) => syllables.map(({ nucleus }) => nucleus[0].sound);
const groupsIn = (sounds: readonly string[]) => groups.filter((group) => sounds.some((sound) => group.includes(sound))).length;
const words = (options: Options, count = 1_000, trace = false): Word[] => createGenerator(language(options)).generateWords(count, { seed: 5, trace });
const rootOf = ({ lexical }: Word) => vowels(lexical?.root);
const wholeOf = ({ lexical }: Word) => vowels(lexical?.syllables);
/** The last `count` vowels of each word, once each. */
const endings = (batch: readonly Word[], count: number) => new Set(batch.map((word) => wholeOf(word).slice(-count).join(" ")));
const neutral = (batch: readonly Word[]) => batch.filter((word) => groupsIn(rootOf(word)) === 0);

it("a word takes the group of the first grouped vowel it is shown, and keeps it", () => {
  const harmony = new WordHarmony({ groups });
  expect(harmony.settle(["i"]).match("a")).toBe("a");
  expect(harmony.settle(["y", "u"]).key).toBe("æ");
  expect(["a", "u", "æ", "i"].map((sound) => harmony.match(sound))).toEqual(["æ", "y", "æ", "i"]);
  expect(["a", "æ", "i"].map((sound) => harmony.fits(sound))).toEqual([false, true, true]);
  expect(harmony.clone().settle(["a"]).key).toBe("æ");
  expect(new WordHarmony(undefined).settle(["æ"]).match("a")).toBe("a");
});

describe("harmony in roots", () => {
  it("draws each root from one group and the neutral vowels, but mixes the groups without the rule", () => {
    const roots = words({}).map(rootOf);
    expect(roots.filter((root) => groupsIn(root) > 1)).toEqual([]);
    for (const group of groups) expect(roots.some((root) => root.includes("i") && root.some((vowel) => group.includes(vowel)))).toBe(true);
    expect(words({ harmony: false }).some((word) => groupsIn(rootOf(word)) === 2)).toBe(true);
  });

  it("goes back for another group when the first cannot fill a later position", () => {
    const options: Options = { stress: "last", banned: [...front, "i", "e"] };
    expect(words(options, 200).filter((word) => !back.includes(rootOf(word).at(-1) ?? "") || groupsIn(rootOf(word)) > 1)).toEqual([]);
    // It remembers which group failed, even when the same neutral vowel comes before the dead end.
    const noMiddle = { midWord: 0 };
    const likelyFront = { phonemes: { y: { nucleus: 1_000_000, ...noMiddle }, a: noMiddle, u: noMiddle, æ: noMiddle, e: noMiddle } };
    const long = createGenerator(language({ ...options, ...likelyFront })).generateWords(50, { seed: 5, syllableCount: 3 }).map(rootOf);
    expect(long.filter(([first, middle, last]) => front.includes(first) || middle !== "i" || !back.includes(last))).toEqual([]);
  });

  it("skips an unstressed vowel change that would mix the groups", () => {
    const { root } = language();
    const alternation = { source: "i", target: "u", probability: 100, coda: [] };
    const roots = words({ changes: { root: { ...root, unstressedFinalNuclei: { preserveCodaInitials: [], alternations: [alternation] } } } }).map(rootOf);
    expect(roots.filter((each) => groupsIn(each) > 1)).toEqual([]);
    const beforeI = new Set(roots.filter((each) => each.at(-1) === "i").map((each) => front.find((vowel) => each.includes(vowel)) ?? "other"));
    expect(beforeI).toContain("y");
    expect(roots.some((each) => each.at(-1) === "i" && each.at(-2) === "a")).toBe(false);
  });
});

describe("harmony in suffixes", () => {
  it("matches one or two suffixes to the root, in sound and letters, and leaves them as listed after neutral vowels", () => {
    const batch = words({ suffixes: [affix("æ")], second: affix("u") });
    const kinds = ["neutral", "back", "front"].map((kind, i) => {
      const own = batch.filter((word) => 1 + groups.findIndex((group) => rootOf(word).some((vowel) => group.includes(vowel))) === i);
      return [kind, endings(own, 2)];
    });
    expect(Object.fromEntries(kinds)).toEqual({ back: new Set(["a u"]), front: new Set(["æ y"]), neutral: new Set(["æ y"]) });
    for (const { written, lexical } of batch) {
      expect(written.clean).toBe(lexical?.syllables.map(({ onset, nucleus }) => onset[0].sound + nucleus[0].sound).join("").replaceAll("æ", "ä"));
    }
  });

  it("leaves prefixes alone, and does not let them choose a suffix's vowel", () => {
    for (const word of words({ prefix: affix("u"), suffixes: [affix("æ")] }, 300)) {
      expect([wholeOf(word)[0], wholeOf(word).at(-1)]).toEqual(["u", rootOf(word).some((vowel) => back.includes(vowel)) ? "a" : "æ"]);
    }
    expect(endings(neutral(words({ prefix: affix("u"), suffixes: [affix("i")], second: affix("æ") })), 2)).toEqual(new Set(["i æ"]));
  });

  const repaired = { banned: ["a", "æ"] };
  const moved = affix("i", { ...attract, allomorphs: [{ ...affix("y"), syllable: { stress: ["primary"] } }] });
  it.each<[string, Options, number, string[]]>([
    ["the vowel it gives an open root", { suffixes: [affix("i", openVowel(["a", "æ"], "u"))] }, 2, ["u i", "y i", "i i", "e i"]],
    ["the vowel its sound rule gives the root", { suffixes: [affix("i", soundRule(["a", "æ"], "u"))] }, 2, ["u i", "y i", "i i", "e i"]],
    ["the vowel its sound rule gives a repaired root", { ...repaired, suffixes: [affix("i", { ...attract, ...soundRule(["i", "e"], "u") })] }, 2, ["u i", "y i"]],
    ["the form it takes after it moves the stress", { suffixes: [moved] }, 1, ["u", "y"]],
    ["the vowel it has under a second suffix's stress", { suffixes: [affix("æ", { stressedNucleus: "y" })], second: affix("i", attract) }, 2, ["u i", "y i"]],
  ])("matches %s", (_, options, count, expected) => {
    const batch = words(options);
    expect(endings(batch, count)).toEqual(new Set(expected));
    expect(batch.filter((word) => groupsIn(wholeOf(word)) > 1)).toEqual([]);
  });

  it("keeps the group when a suffix moves the stress onto a vowel that cannot carry it", () => {
    const batch = words({ ...repaired, suffixes: [affix("æ", attract)] }, 500, true);
    expect(batch.some(({ trace }) => trace?.repairs.some(({ rule }) => rule === "repairFinalStressedNuclei"))).toBe(true);
    expect(batch.filter((word) => groupsIn(wholeOf(word)) > 1)).toEqual([]);
  });

  const toBack = soundRule(["i", "e"], "u");
  it.each<[string, Options]>([
    ["a sound rule", { suffixes: [affix("a", toBack)] }],
    ["a sound rule and a second suffix", { suffixes: [affix("a", toBack)], second: affix("y") }],
    ["a neutral suffix's sound rule and a second suffix", { suffixes: [affix("i", toBack)], second: affix("æ") }],
    ["an open vowel's replacement", { suffixes: [affix("a", openVowel(["i", "e"], "u"))] }],
    ["a neutral suffix's replacement and a second suffix", { suffixes: [affix("i", openVowel(["i", "e"], "u"))], second: affix("æ") }],
    ["a stress repair, then a sound rule", { banned: ["i"], suffixes: [affix("a", { ...attract, ...soundRule(front, "u") })] }],
    ["a stress repair, a sound rule and a second suffix", { banned: ["i"], suffixes: [affix("i", { ...attract, ...soundRule(front, "u") })], second: affix("æ") }],
    ["a stress repair of the first suffix", { banned: ["y"], suffixes: [affix("y", { ...main, stressedNucleus: "y" })], second: affix("u", attract) }],
    ["the first suffix's stressed vowel", { suffixes: [affix("i", { stressedNucleus: "u" })], second: affix("æ", attract) }],
    ["a stress repair before a neutral suffix and a second suffix", { banned: ["i"], suffixes: [affix("i", attract)], second: affix("æ") }],
    ["a stress repair of a neutral suffix before a second suffix", { banned: ["i"], suffixes: [affix("i")], second: affix("æ", attract) }],
    ["a prefix and a stress repair", { banned: ["i"], prefix: affix("i"), suffixes: [affix("æ", attract)] }],
  ])("keeps one group after a neutral root with %s", (_, options) => {
    const batch = words(options, 2_000);
    const mixed = batch.filter(({ lexical }) => lexical && groupsIn([...vowels(lexical.root), ...vowels(lexical.syllables.slice(lexical.rootSyllableStart))]) > 1);
    expect(endings(mixed, 4)).toEqual(new Set());
    expect(new Set(batch.map((word) => groupsIn(wholeOf(word))))).toContain(1);
  });
});

describe("a suffix that few roots can carry", () => {
  it("gets another root when its matching vowel cannot carry its stress", () => {
    // After a front root the suffix could only be /æ/, /y/, /i/ or /e/, and none of them can end a stressed word.
    const options: Options = { suffixes: [affix("i", main)], banned: ["i", "e", "æ"], checkedVowels: ["y"] };
    const batch = words(options, 300, true);
    expect(batch.filter((word) => !back.includes(wholeOf(word).at(-1) ?? "") || groupsIn(wholeOf(word)) !== 1)).toEqual([]);
    expect(batch.some(({ trace }) => (trace?.morphology?.stressRedraws ?? 0) > 0)).toBe(true);
    // It keeps looking when only about one root in 200 works.
    const rare = createGenerator(language({ ...options, phonemes: { y: { nucleus: 400 } } })).generateWord({ seed: 108, trace: true });
    expect(back).toContain(wholeOf(rare).at(-1));
  });

  it("gets another root when its own listed vowel is the problem", () => {
    const batch = words({
      suffixes: [affix("æ", main)], banned: ["i", "æ"], checkedVowels: ["y"], phonemes: { e: { nucleusWordPosition: { initial: 1, medial: 1, final: 0 } } },
    }, 300);
    expect(endings(batch, 1)).toEqual(new Set(["a"]));
  });

  it("gets another root of the same group when only some of them fit", () => {
    // The suffix can end a stressed word only as /ku/ or /ky/, the form it takes after /a/ or /æ/.
    const notFinal = { nucleusWordPosition: { initial: 1, medial: 1, final: 0 } };
    const batch = words({
      suffixes: [affix("i", { ...main, allomorphs: [{ ...affix("u"), syllable: { nucleus: { sounds: ["a", "æ"] } } }] })],
      banned: ["i", "e", "a", "æ"], phonemes: { u: notFinal, y: notFinal }, changes: { rootLengths: { 4: { 2: 1 } } },
    });
    expect(endings(batch, 2)).toEqual(new Set(["a u", "æ y"]));
  });

  it("is reported when no root can carry it", () => {
    const options: Options = { suffixes: [affix("i", main)], banned: ["i", "e"], checkedVowels: [...back, ...front] };
    expect(() => words(options, 20)).toThrow("None of 10001 roots had a vowel that can carry the stress of its affixes.");
  });
});
