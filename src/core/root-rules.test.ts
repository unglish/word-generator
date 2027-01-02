/** The small rules that roots are built and repaired with, on readable sounds. */
import { describe, expect, it } from "vitest";
import type { CodaConstraints, PhonologyConfig } from "../config/language.js";
import { englishConfig } from "../index.js";
import { cvLanguage } from "../test-support/cv-language.js";
import { readSounds, writeSounds } from "../test-support/sounds.js";
import type { Phoneme, Syllable } from "../types.js";
import { alternateFinalVowel, clearBannedSecondaryStress, repairRootVowels, repairStressedVowels, UnrepairableStress } from "./nucleus-repair.js";
import { buildPhonology, isLegalCluster, isLegalJoin, type Phonology } from "./phonology.js";
import { createRimeRules } from "./rime-rules.js";
import { matchingCodaPenalty, penalizeCodas, tripleVowelPenalty } from "./root-repetition.js";
import { bridgeVowels, dropBannedSounds } from "./syllable-joins.js";
import { WordHarmony } from "./vowel-harmony.js";

const { phonology: english, root: englishRoot } = englishConfig;
const { codaConstraints, clusterLimits, sonority } = english;
if (!codaConstraints || !sonority || englishRoot.engine !== "joint-rime-onset") throw new Error("English has these rules.");

const withPhonology = (changes: Partial<PhonologyConfig>) => buildPhonology({ ...englishConfig, phonology: { ...english, ...changes } });
const phonemesOf = (sounds: string): Phoneme[] =>
  sounds.split(" ").flatMap((sound) => english.phonemes.find((phoneme) => phoneme.sound === sound) ?? []);
/** Run a rule on a root's sounds, and read what it made of them. */
function changed(sounds: string, rule: (syllables: Syllable[]) => void, phonology = english): string {
  const syllables = readSounds({ phonology }, sounds);
  rule(syllables);
  return writeSounds(syllables);
}

describe("clusters", () => {
  const unlisted = { ...clusterLimits, attestedOnsets: undefined, attestedCodas: undefined };
  const bySonority = { clusterLimits: unlisted };

  it.each<[string, "onset" | "coda", string, refuses: Partial<PhonologyConfig>, allows: Partial<PhonologyConfig>]>([
    ["a list of onsets", "onset", "v l", {}, bySonority],
    ["the longest onset", "onset", "s t r", { clusterLimits: { ...clusterLimits, maxOnset: 2 } }, {}],
    ["the longest coda without a sound to add", "coda", "m p t s", { clusterLimits: { ...unlisted, codaAppendants: [] } }, bySonority],
    ["the voicing of a coda", "coda", "d s", bySonority, { ...bySonority, codaConstraints: { ...codaConstraints, voicingAgreement: false } }],
    ["the place of a nasal before a stop", "coda", "m t", bySonority, { ...bySonority, codaConstraints: { ...codaConstraints, homorganicNasalStop: false } }],
    ["the last sounds of a root", "coda", "ʒ", { codaConstraints: { ...codaConstraints, allowedFinal: ["t"] } }, {}],
    ["the ends that no root has", "coda", "n s", { bannedWordFinalCodas: [["n", "s"]] }, {}],
    ["the ends that no root has, in a longer coda", "coda", "k t s", { bannedWordFinalCodas: [["t", "s"]] }, {}],
    ["the order of an onset, but for an exempt sound", "onset", "s t", { ...bySonority, sonority: { ...sonority, exempt: [] } }, bySonority],
    ["the order of any other onset", "onset", "ʃ t", bySonority, { ...bySonority, sonority: { ...sonority, exempt: ["ʃ"] } }],
    ["the order of a coda", "coda", "t r", bySonority, { ...bySonority, sonority: undefined }],
  ])("follow %s", (_, segment, sounds, refuses, allows) => {
    const legal = (changes: Partial<PhonologyConfig>) => isLegalCluster(withPhonology(changes), segment, phonemesOf(sounds), true);
    expect([legal(refuses), legal(allows)]).toEqual([false, true]);
  });

  it("may have inside a root what they may not have at its end", () => {
    const phonology = withPhonology({ bannedWordFinalCodas: [["n", "s"]], codaConstraints: { ...codaConstraints, allowedFinal: ["t"] } });
    expect([true, false].map((atEnd) => isLegalCluster(phonology, "coda", phonemesOf("n s"), atEnd))).toEqual([false, true]);
  });

  it("must be whole, not the start of a longer one", () => {
    const phonology = withPhonology({ clusterLimits: { ...clusterLimits, attestedOnsets: [["s", "k", "w"]] } });
    expect(["s k", "s k w"].map((sounds) => isLegalCluster(phonology, "onset", phonemesOf(sounds), true))).toEqual([false, true]);
  });
});

describe("joins", () => {
  const phonology = withPhonology({});

  it.each<[string, coda: string, onset: string, legal: boolean]>([
    ["s and a stop, as in monster", "n", "s t", true], ["sh and a stop", "n", "ʃ t", false],
    ["the same sound twice", "t", "t", false], ["two stops, one at the teeth", "k", "t", true], ["two other stops", "p", "k", false],
    ["an onset that opens more than the coda", "l k", "r", false], ["a coda that rises", "k m", "k", false],
  ])("judge %s", (_, coda, onset, legal) => {
    expect(isLegalJoin(phonology, phonemesOf(coda), phonemesOf(onset))).toBe(legal);
  });

  it("depend on the sounds that the config exempts, and on nothing without an order", () => {
    const join = (changed: Phonology, onset: string) => isLegalJoin(changed, phonemesOf("n"), phonemesOf(onset));
    const withSh = withPhonology({ sonority: { ...sonority, exempt: ["ʃ"] } });
    expect([join(withSh, "s t"), join(withSh, "ʃ t")]).toEqual([false, true]);
    expect(join(withPhonology({ sonority: undefined }), "ʃ t")).toBe(true);
  });

  it.each([
    ["ˈæm.kə", "ˈæ.kə"], ["ˈbɪmps.hæt", "ˈbɪ.hæt"], ["ˈlɪnθ.hæt", "ˈlɪn.hæt"], ["ˈæp.tɪ", "ˈæp.tɪ"], ["ˈæ.tɪn", "ˈæ.tɪn"],
    ["ˈbʌ.hʌt", "ˈbʌ.ʌt"], ["bi:.ˈheɪv", "bi:.ˈheɪv"],
  ])("lose banned sounds: %s becomes %s", (before, after) => {
    expect(changed(before, (syllables) => dropBannedSounds(phonology, syllables, undefined))).toBe(after);
  });

  it("lose the onsets that the config names after the vowels it names", () => {
    const afterBee = withPhonology({ medialOnsetDrops: [{ onset: "h", afterOpen: ["i:"] }] });
    const drop = (sounds: string) => changed(sounds, (syllables) => dropBannedSounds(afterBee, syllables, undefined));
    expect(["bi:.ˈheɪv", "ˈbʌ.hʌt"].map(drop)).toEqual(["bi:.ˈeɪv", "ˈbʌ.hʌt"]);
  });

  it.each([
    ["ˈki:.ət", [], "ˈki:.hət"], ["ˈki:.ət", [1], "ˈki:.ət"], ["ˈki:.kət", [], "ˈki:.kət"], ["ˈki:k.ət", [], "ˈki:k.ət"],
    // The config drops an h after this vowel, so adding one would do nothing.
    ["ˈkʌ.ət", [], "ˈkʌ.ət"],
  ])("get a bridge between vowels unless planned: %s, planned %j, becomes %s", (before, planned, after) => {
    const bridges = [[phonemesOf("h")[0], 1]] as const;
    expect(changed(before, (syllables) => bridgeVowels(bridges, phonology, syllables, { rand: () => 0, trace: undefined }, (i) => !planned.includes(i)))).toBe(after);
  });
});

describe("rime rules", () => {
  const rules: CodaConstraints = {
    bannedOnsetRimeCombinations: [{ onsetFinal: ["p"], coda: ["f"] }, { onsetFinal: ["r"], nucleus: ["ɚ"], coda: ["r"] }],
    wholeOnsetRimes: [
      { onsets: [["s", "p"], ["s", "t"]], nuclei: ["u", "ɑ"], bannedCoda: ["ŋ"] },
      { onsets: [["g", "w"]], nuclei: ["ɪ"], after: { nuclei: ["ɛ"], codaFinal: ["n"] } },
    ],
  };
  const rimes = createRimeRules(rules);
  const ONSETS = ["s p", "s t", "p", "s p l", "", "r", "s t r", "r w"].map(phonemesOf);

  it("read a listed onset as a whole, and any other by its last sound", () => {
    const allowed = (vowel: string) => ONSETS.map((onset) => rimes.nucleusFitsOnset(vowel, onset));
    expect(allowed("u")).toEqual(ONSETS.map(() => true));
    expect(allowed("ɛ")).toEqual([false, false, true, true, true, true, true, true]);
    expect(allowed("ɚ")).toEqual([false, false, true, true, true, false, false, true]);
    // The ban for a last "p" still applies to "s p".
    expect(ONSETS.map((onset) => [...rimes.bannedCodaAfter(onset)].sort().join(" "))).toEqual(["f ŋ", "ŋ", "f", "", "", "r", "r", ""]);
  });

  it("let an onset follow only the syllables it is listed after", () => {
    const fits = (onset: string, previous: string) => rimes.onsetFitsAfter(phonemesOf(onset), previous ? readSounds(englishConfig, previous)[0] : undefined);
    expect(["ˈtɛn", "ˈtɛln", "", "ˈtɛ", "ˈtɛt", "ˈtun"].map((previous) => fits("g w", previous))).toEqual([true, true, false, false, false, false]);
    expect(fits("s t", "")).toBe(true);
  });

  it("check the sound right after a vowel in its coda, or in the next onset of an open syllable", () => {
    const { nucleusFitsCoda, nucleusFitsNextOnset } = createRimeRules(codaConstraints);
    expect([["r"], ["t"], ["t", "r"]].map((coda) => nucleusFitsCoda("ɚ", phonemesOf(coda.join(" "))))).toEqual([false, true, true]);
    expect([["k", "ŋ"], ["ŋ"]].map((coda) => nucleusFitsCoda("ɚ", phonemesOf(coda.join(" "))))).toEqual([false, false]);
    const next = [["", "r"], ["", "t r"], ["t", "r"], ["", ""]].map(([coda, onset]) => nucleusFitsNextOnset("ɚ", phonemesOf(coda), phonemesOf(onset)));
    expect(next).toEqual([false, true, true, true]);
    expect(nucleusFitsNextOnset("ə", [], phonemesOf("r"))).toBe(true);
  });
});

describe("vowel repairs", () => {
  type Vowels = Readonly<Record<string, Partial<Phoneme>>>;
  interface Repair {
    readonly roll?: number;
    /** The part of the sounds that is the root. */
    readonly root?: string;
    readonly start?: number;
    readonly attested?: string;
  }
  const plain = { nucleus: 1, startWord: 1, midWord: 1, endWord: 1 };

  /** Repair a word whose language draws only these vowels. */
  function repair(sounds: string, vowels: Vowels, { roll = 0, root = sounds, start = 0, attested }: Repair = {}): string {
    const phonemes = english.phonemes.map((phoneme): Phoneme => phoneme.nucleus === undefined ? phoneme : { ...phoneme, ...plain, nucleus: 0, ...vowels[phoneme.sound] });
    const config = { ...english, phonemes };
    const phonology: Phonology = {
      ...buildPhonology({ root: cvLanguage().root, phonology: config }), ...(attested && { attestedRimes: new Set([attested]) }),
    };
    const span = { syllables: readSounds({ phonology: config }, root), start, harmony: new WordHarmony(undefined) };
    return changed(sounds, (syllables) => {
      repairStressedVowels(phonology, syllables, span, "repairStressedNuclei", { rand: () => roll, trace: undefined });
      if (root === sounds) repairRootVowels(phonology, syllables, span, { rand: () => roll, trace: undefined });
    }, config);
  }

  const fur = { "ɚ": { nucleus: 10 }, u: { nucleus: 1 } };
  const never = (place: "initial" | "medial" | "final") => ({ nucleus: 1, nucleusWordPosition: { initial: 1, medial: 1, final: 1, [place]: 0 } });
  it.each<[string, string, Vowels, string]>([
    ["under the main stress", "ˈkət", fur, "ˈkɚt"],
    ["nowhere else", "ˈku.kət", { ...fur, "ə": plain }, "ˈku.kət"],
    ["with one that fits the onset", "ˈdrət", fur, "ˈdrut"],
    ["with one that fits the coda", "ˈkəŋ", { ...fur, "ɪ": { nucleus: 1 } }, "ˈkɪŋ"],
    ["with one that fits the next onset", "ˈkə.ru", fur, "ˈku.ru"],
    ["with one that fits the whole onset", "ˈkjət", { "ɛ": { nucleus: 10 }, u: { nucleus: 1 } }, "ˈkjut"],
    ["in the middle of a root", "ˈku.tɛ.ku", { ...fur, "ɛ": never("medial") }, "ˈku.tɚ.ku"],
    ["at the start of a root", "ˈɛŋ", { ...fur, "ɛ": never("initial"), "ɪ": { nucleus: 1 } }, "ˈɪŋ"],
    ["at the end of a root", "ˈku.tɛ", { u: { nucleus: 1 }, "ɛ": { nucleus: 9 } }, "ˈku.tu"],
    ["before a sound that it can't have", "ˈku.tɚ.ru", { "ɚ": { nucleus: 9 }, u: { nucleus: 1 } }, "ˈku.tu.ru"],
  ])("replace a vowel %s: /%s/", (_, sounds, vowels, expected) => {
    expect(repair(sounds, vowels)).toBe(expected);
  });

  it.each([
    ["stress", "ˈkət", { "ɑ": { nucleus: 1 }, u: { nucleus: 3, startWord: 500 } }, 0.24, 0.25, ["ˈkɑt", "ˈkut"]],
    ["place", "ˈku.tɛ.ku", {
      "ɑ": { nucleus: 1, nucleusWordPosition: { initial: 1, medial: 2, final: 1 } },
      u: { nucleus: 2, nucleusWordPosition: { initial: 1, medial: 3, final: 1 } }, "ɛ": never("medial"),
    }, 0.24, 0.25, ["ˈku.tɑ.ku", "ˈku.tu.ku"]],
  ])("weigh the vowels for a %s repair", (kind, sounds, vowels, below, at, expected) => {
    expect([kind, ...[below, at].map((roll) => repair(sounds, vowels, { roll }))]).toEqual([kind, ...expected]);
  });

  it("keep the root's rules inside the root, and leave its affixes free", () => {
    // The r comes from a suffix, and the first vowel of the second word from a prefix.
    expect(repair("ˈkə.ru", fur, { root: "ˈkə" })).toBe("ˈkɚ.ru");
    expect(repair("ˈrə.kəŋ", fur, { root: "kəŋ", start: 1 })).toBe("ˈrɚ.kəŋ");
    expect(repair("ku.ˈkəŋ", { ...fur, "ɪ": { nucleus: 1 } }, { root: "ˈkəŋ", start: 1 })).toBe("ku.ˈkɪŋ");
  });

  it("leave a vowel that the next onset can follow", () => {
    // A gw comes only after the vowels of language, penguin and linguist.
    expect(repair("ˈkəŋ.gwɪn", { "ʌ": { nucleus: 10 }, "ɪ": { nucleus: 1 } }, { roll: 0.5 })).toBe("ˈkɪŋ.gwɪn");
  });

  it("prefer the vowels that dictionary roots have before the whole coda", () => {
    const vowels = { "ɑ": { nucleus: 9 }, u: { nucleus: 1 } };
    expect(repair("ˈkəkt", vowels, { attested: "u k t" })).toBe("ˈkukt");
    expect(repair("ˈkəkt", vowels, { attested: "u k" })).toBe("ˈkɑkt");
  });

  it.each<Vowels>([{}, { "ə": plain }, { "ɚ": plain }])("give up when no vowel fits, which draws another root: %j", (vowels) => {
    expect(() => repair("ˈdrət", vowels)).toThrow(new UnrepairableStress("No vowel can stand in syllable 1 of /drət/."));
  });

  it.each<[string, "no" | "neutral" | "other", number, string]>([
    ["ˈkæ.tə", "no", 0.54, "ˈkæ.ti:"], ["ˈkæ.tə", "no", 0.56, "ˈkæ.tə"], ["ˈkæ.tə", "neutral", 0, "ˈkæ.tə"], ["kæ.ˈtə", "no", 0, "kæ.ˈtə"],
    // The same vowel twice would follow.
    ["ˈki:.tə", "no", 0, "ˈki:.tə"],
    ["ˈkæ.ti:s", "neutral", 0, "ˈkæ.təs"], ["ˈkæ.ti:s", "other", 0, "ˈkæ.ti:s"], ["ˈkæ.ti:ld", "no", 0, "ˈkæ.təld"], ["ˈkæ.fi:ld", "no", 0, "ˈkæ.fi:ld"],
    ["ˈkæ.tɔr", "no", 0, "ˈkæ.tɔr"],
  ])("give a weak last syllable the vowel that roots prefer: %s, suffix %s, roll %s, becomes %s", (before, suffixed, roll, after) => {
    const { unstressedFinalNuclei: rules } = englishRoot;
    if (!rules) throw new Error("English alternates final vowels.");
    const alternations = [...rules.alternations, { source: "ɔ", target: "ə", coda: ["r"], probability: 100 }];
    const stage = { rand: () => roll, trace: undefined };
    expect(changed(before, (syllables) => alternateFinalVowel({ ...rules, alternations }, buildPhonology(englishConfig), syllables, suffixed, stage))).toBe(after);
  });

  it("clear a secondary stress that its vowel can't carry", () => {
    const clear = (sounds: string) => changed(sounds, (syllables) => clearBannedSecondaryStress(buildPhonology(englishConfig), syllables, undefined));
    expect(["ˈkæ.ˌtɚ", "ˈkæ.ˌtə", "ˈkæ.ˌtu"].map(clear)).toEqual(["ˈkæ.tɚ", "ˈkæ.tə", "ˈkæ.ˌtu"]);
  });
});

describe("repeated sounds", () => {
  const policy = { tripleNucleusMultiplier: 0.2, matchingCodaMultiplier: 0.3, matchingCodaOverrides: { l: 0.02, p: 1 }, preserveCodaInitials: [] };
  const syllables = (sounds: string) => readSounds(englishConfig, sounds);

  it("hold back a third identical vowel, in roots of three syllables or more", () => {
    const penalty = { sound: "ɪ", multiplier: 0.2 };
    expect([["ˈkɪ.tɪ", 4], ["ˈkɪ.tɪ", 2], ["ˈkɪ.tə", 4], ["ˈkɪ", 4]].map(([sounds, count]) => tripleVowelPenalty(policy, syllables(String(sounds)), Number(count))))
      .toEqual([penalty, undefined, undefined, undefined]);
    expect(tripleVowelPenalty(undefined, syllables("ˈkɪ.tɪ"), 4)).toBeUndefined();
  });

  it("hold back a coda that starts like the onset ends, by its own multiplier if it has one", () => {
    expect(["t", "s l", "p", ""].map((onset) => matchingCodaPenalty(policy, phonemesOf(onset))?.multiplier)).toEqual([0.3, 0.02, undefined, undefined]);
  });

  it("keep the share of protected codas when they lower the matching ones", () => {
    const options: [string, number][] = [["l", 20], ["n", 30], ["r", 50]];
    const penalize = (preserved: string[]) => penalizeCodas(options, (sound) => sound, { sound: "l", multiplier: 0.25 }, preserved);
    expect(penalize(["r"])).toEqual([["l", 5], ["n", 30], ["r", 35]]);
    expect(penalize(["l", "r"])).toEqual(penalize(["r"]));
  });
});
