/** What the sound rules do to English words, mostly on one sample of 40,000. `root-rules.test.ts` has the rules one by one. */
import { describe, expect, it } from "vitest";
import cmuReference from "../../evaluation/review/wordlikeness/artifacts/reference-v1.json";
import { syllabify, type SoundSyllable } from "../../evaluation/review/wordlikeness/model.js";
import type { CodaConstraints, LanguageConfig, PhonologyConfig, RootRules } from "../config/language.js";
import { createGenerator, englishConfig } from "../index.js";
import { ipaToArpabet } from "../phonotactic/ipa-to-arpabet.js";
import { findExample } from "../test-support/find-example.js";
import type { LexicalForm, Syllable, Word } from "../types.js";
import { buildPhonology } from "./phonology.js";
import type { StructuralTrace } from "./trace.js";

const { phonology, root, morphology } = englishConfig;
const { codaConstraints, stressBans, sonority } = phonology;
const { hiatusPolicy, rootRepetition } = root;
if (!codaConstraints || !sonority || !hiatusPolicy || !rootRepetition || !morphology) throw new Error("English has these rules.");

const withPhonology = (changes: Partial<PhonologyConfig>): LanguageConfig => ({ ...englishConfig, phonology: { ...phonology, ...changes } });
const withConstraints = (changes: Partial<CodaConstraints>) => withPhonology({ codaConstraints: { ...codaConstraints, ...changes } });
const withRoot = (changes: Partial<RootRules>): LanguageConfig => ({ ...englishConfig, root: { ...root, ...changes } });

interface SampledWord extends Word {
  readonly lexical: LexicalForm;
}
const sampleOf = (config: LanguageConfig, count: number) => createGenerator(config).generateWords(count, { seed: 20261123 })
  .flatMap((word): SampledWord[] => word.lexical ? [{ ...word, lexical: word.lexical }] : []);
const sample = sampleOf(englishConfig, 40_000);

const firstOf = ({ onset }: Syllable) => onset[0]?.sound;
const vowelOf = ({ nucleus }: Syllable) => nucleus[0].sound;
const endOf = ({ coda }: Syllable) => coda.at(-1)?.sound;
const isSound = (sounds: readonly string[], sound: string | undefined) => sound !== undefined && sounds.includes(sound);
/** The coda and onset sounds that meet between syllables, such as `n|z`. */
const joinsOf = (syllables: readonly Syllable[]) => syllables.slice(1).map((syllable, i) => `${endOf(syllables[i])}|${firstOf(syllable)}`);
const percent = (words: readonly unknown[], of: readonly unknown[]) => 100 * words.length / of.length;
const beforeR = (syllables: readonly Syllable[]) => syllables.some((syllable, i) => vowelOf(syllable) === "ɚ"
  && (syllable.coda[0]?.sound === "r" || (!syllable.coda.length && syllables[i + 1]?.onset[0]?.sound === "r")));
const afterR = (syllables: readonly Syllable[]) => syllables.some((syllable) =>
  syllable.onset.at(-1)?.sound === "r" && (vowelOf(syllable) === "ɚ" || syllable.coda.some(({ sound }) => sound === "r")));

describe("a root never has", () => {
  const { bannedJoins } = buildPhonology(englishConfig);
  const { bannedNucleusCodaCombinations: rimeBans = [] } = codaConstraints;

  it.each<[string, broken: (root: readonly Syllable[]) => boolean, without: LanguageConfig, withRule?: LanguageConfig]>([
    ["the vowel of fur before an r (#410)", beforeR, withConstraints({ bannedNucleusCodaCombinations: rimeBans.filter(({ coda }) => !coda.includes("r")) })],
    ["an r before the vowel of fur or another r (#497)", afterR, withConstraints({ bannedOnsetRimeCombinations: [] })],
    ["another vowel after the y of cute, or a gw after another sound than ng",
      (syllables) => syllables.some((syllable, i) => (syllable.onset.length > 1 && syllable.onset.at(-1)?.sound === "j" && !isSound(["u", "ʊ", "ə", "ɚ"], vowelOf(syllable)))
        || (firstOf(syllable) === "g" && syllable.onset[1]?.sound === "w" && endOf(syllables[i - 1] ?? syllable) !== "ŋ")),
      withConstraints({ wholeOnsetRimes: [] })],
    ["sounds that may not meet (#418, #485, #496, #514)", (syllables) => joinsOf(syllables).some((join) => bannedJoins.has(join)), withPhonology({ boundaryRules: [] })],
    ["an h after the vowel of cup or foot", (syllables) => syllables.some((syllable, i) => i > 0 && firstOf(syllable) === "h" && !syllables[i - 1].coda.length
      && isSound(["ʌ", "ʊ"], vowelOf(syllables[i - 1]))), withPhonology({ medialOnsetDrops: [] })],
    ["the main stress on the last vowel of sofa", (syllables) => syllables.some((syllable) => syllable.stress === "ˈ" && vowelOf(syllable) === "ə"),
      withPhonology({ stressBans: { ...stressBans, primaryBan: [] } })],
    ["a secondary stress on the weak vowels of sofa and letter", (syllables) => syllables.some((syllable) => syllable.stress === "ˌ" && isSound(["ə", "ɚ"], vowelOf(syllable))),
      withPhonology({ stressBans: { ...stressBans, secondaryBan: [] } })],
    ["a vowel at its end that the config says needs a consonant", (syllables) => syllables.slice(-1).some((syllable) => !syllable.coda.length && vowelOf(syllable) === "ɑ"),
      englishConfig, withPhonology({ checkedVowels: [...phonology.checkedVowels ?? [], "ɑ"] })],
    ["a final coda that the config bans", (syllables) => syllables.slice(-1).some(({ coda }) => coda.map(({ sound }) => sound).join(" ").endsWith("n s")),
      englishConfig, withPhonology({ bannedWordFinalCodas: [...phonology.bannedWordFinalCodas ?? [], ["n", "s"]] })],
  ])("%s", (property, broken, without, withRule) => {
    const words = withRule ? sampleOf(withRule, 3_000) : sample;
    expect(words.filter(({ lexical }) => broken(lexical.root)).map(({ pronunciation }) => pronunciation)).toEqual([]);
    const found = findExample(({ lexical }) => broken(lexical?.root ?? []), { property: `${property}, with its rule off`, limit: 20_000, generator: createGenerator(without) });
    expect(found.word.pronunciation).not.toBe("");
  });

  it("the same consonant twice in a coda", () => {
    const repeats = (coda: Syllable["coda"]) => coda.some(({ sound }, i) => sound === coda[i - 1]?.sound);
    expect(sample.filter(({ lexical }) => lexical.root.some(({ coda }) => repeats(coda)))).toEqual([]);
  });
});

describe("English words have", () => {
  const roots = (has: (syllables: readonly Syllable[]) => boolean) => ({ lexical }: SampledWord) => has(lexical.root);
  const closedFoot = (syllables: readonly Syllable[]) => syllables.slice(-1).some((syllable) => vowelOf(syllable) === "ʊ" && syllable.coda.length > 0);

  it.each<[string, (word: SampledWord) => boolean]>([
    ...["n|z", "l|v", "g|z", "s|t", "s|k"].map((join): [string, (word: SampledWord) => boolean] => [`${join} inside a root`, roots((syllables) => joinsOf(syllables).includes(join))]),
    ["sp inside a root", roots((syllables) => joinsOf(syllables).includes("s|p") || syllables.slice(1).some(({ onset }) => onset[0]?.sound === "s" && onset[1]?.sound === "p"))],
    ["y or w straight after a vowel", roots((syllables) => joinsOf(syllables).some((join) => ["undefined|j", "undefined|w"].includes(join)))],
    ["the vowel of foot before the last consonant of one syllable", roots((syllables) => syllables.length === 1 && closedFoot(syllables))],
    ["the vowel of foot before the last consonant of two syllables", roots((syllables) => syllables.length === 2 && closedFoot(syllables))],
    ["a final er with the main stress", ({ syllables }) => syllables.length > 1 && syllables.slice(-1).some((syllable) => vowelOf(syllable) === "ɚ" && syllable.stress === "ˈ")],
    // The rules above are for roots. A prefix keeps its sounds, as in *overrule* and *mishap*.
    ["over- before an r", ({ lexical: { syllables, root: [first], rootSyllableStart: start } }) => start > 0 && vowelOf(syllables[start - 1]) === "ɚ" && firstOf(first) === "r"],
    ["mis-, dis- or out- before an h", ({ lexical: { root: [first], rootSyllableStart }, written }) => rootSyllableStart === 1 && firstOf(first) === "h" && /^(mis|dis|out)h/.test(written.clean)],
  ])("%s", (_, has) => {
    expect(sample.some(has)).toBe(true);
  });

  it("one main stress, never on a reduced vowel, and no mark on a single syllable", () => {
    const main = ({ syllables }: Word) => syllables.filter(({ stress }) => stress === "ˈ");
    expect(sample.filter((word) => main(word).length !== 1 || main(word)[0].nucleus[0].reduced || vowelOf(main(word)[0]) === "ə")).toEqual([]);
    const single = sample.filter(({ syllables }) => syllables.length === 1);
    expect(single.length).toBeGreaterThan(1_000);
    expect(single.filter(({ pronunciation }) => pronunciation.includes("ˈ"))).toEqual([]);
  });

  it("an r before r-coloured vowels about as rarely as the dictionary, and only where an affix joins (#497)", () => {
    expect(percent(sample.filter(({ syllables }) => afterR(syllables)), sample)).toBeLessThan(0.19);
  });

  it("a full vowel in -ing and before k, g, sh, ch, j and v, and a weak one about a third of the time before z, s, d and t (#475)", () => {
    const rimes = sample.flatMap(({ lexical, syllables }) => lexical.syllables.flatMap((syllable, i) =>
      vowelOf(syllable) === "ɪ" && !syllables[i].stress && syllable.coda.length ? [{ coda: syllable.coda[0].sound, spoken: vowelOf(syllables[i]) }] : []));
    const full = rimes.filter(({ coda }) => isSound(["ŋ", "k", "g", "ʃ", "tʃ", "dʒ", "v"], coda));
    expect(full.filter(({ coda }) => coda === "ŋ").length).toBeGreaterThan(500);
    expect(full.filter(({ spoken }) => spoken !== "ɪ")).toEqual([]);
    const weakened = rimes.filter(({ coda }) => isSound(["z", "s", "d", "t"], coda));
    expect(weakened.length).toBeGreaterThan(1_500);
    expect(percent(weakened.filter(({ spoken }) => spoken === "ə"), weakened)).toBeGreaterThan(20);
    expect(percent(weakened.filter(({ spoken }) => spoken === "ə"), weakened)).toBeLessThan(50);
  });

  it("the same vowel three times running less often than without the penalty", () => {
    const triples = (tripleNucleusMultiplier: number) => createGenerator(withRoot({ rootRepetition: { ...rootRepetition, tripleNucleusMultiplier } }))
      .generateWords(1_000, { seed: 1, syllableCount: 5, morphology: false })
      .filter(({ lexical }) => lexical?.root.some((syllable, i, all) => i > 1 && new Set([all[i - 2], all[i - 1], syllable].map(vowelOf)).size === 1)).length;
    expect(triples(1)).toBeGreaterThan(0);
    expect(triples(rootRepetition.tripleNucleusMultiplier)).toBeLessThan(0.7 * triples(1));
  });
});

describe("where two syllables meet", () => {
  const traced = (config: LanguageConfig, count: number) => createGenerator(config).generateWords(count, { seed: 1, syllableCount: 4, morphology: false, trace: true });
  const events = (config: LanguageConfig): StructuralTrace[] => traced(config, 1_000).flatMap(({ trace }) => trace?.structural ?? []);
  const drops = (config: LanguageConfig) => events(config).flatMap((entry) => entry.event === "boundaryDrop" ? entry.reason : []);
  const bridges = (changes: Partial<typeof hiatusPolicy>, more: Partial<LanguageConfig> = {}) =>
    events({ ...withRoot({ hiatusPolicy: { ...hiatusPolicy, planGuardProbability: 0, ...changes } }), ...more }).flatMap((entry) => entry.event === "vowelHiatusFallback" ? entry.inserted : []);

  it.each([["equalSonorityDrop", "equal-sonority"], ["risingCodaDrop", "rising-coda"]] as const)("%s sets how often a coda loses a sound by choice", (chance, reason) => {
    const [always, never] = [100, 0].map((value) => drops(withPhonology({ sonority: { ...sonority, [chance]: value } })));
    expect(always).toContain(reason);
    expect(never).not.toContain(reason);
  });

  it("two vowels get the config's own bridge, or none", () => {
    expect(new Set(bridges({ fallbackBridgeOnsets: [["n", 1]] }))).toEqual(new Set(["n"]));
    expect(events(withRoot({ hiatusPolicy: undefined })).filter(({ event }) => event === "vowelHiatusFallback")).toEqual([]);
    const afterOpen = phonology.phonemes.filter(({ nucleus }) => nucleus !== undefined).map(({ sound }) => sound);
    expect(bridges({})).toContain("h");
    expect(bridges({}, withPhonology({ medialOnsetDrops: [{ onset: "h", afterOpen }] }))).toEqual([]);
  });

  it("vowels touch only where the plan put them, in the finished root too", () => {
    let pairs = 0;
    for (const { trace, lexical } of traced(withRoot({ hiatusPolicy: { ...hiatusPolicy, planGuardProbability: 0 } }), 2_000)) {
      if (!trace || !lexical) throw new Error("A traced word has its root.");
      const touching = lexical.root.flatMap(({ onset }, i) => i > 0 && !onset.length && !lexical.root[i - 1].coda.length ? [i] : []);
      // A later drop may still remove an h after the vowel of cup or foot.
      const dropped = trace.repairs.some(({ rule }) => rule === "repairHAfterBackVowel");
      for (const i of dropped ? [] : touching) expect([trace.syllablePlans[i - 1].codaLength, trace.syllablePlans[i].onsetLength]).toEqual([0, 0]);
      pairs += touching.length;
    }
    expect(pairs).toBeGreaterThan(0);
  });
});

describe("consonants that meet between a root's syllables", () => {
  const cmuOnsets = new Set(cmuReference.model.initial_onsets);
  const arpabet = (phonemes: Syllable["onset"], stress = "") => phonemes.map(({ sound }) => `${ipaToArpabet(sound)}${stress}`);
  /** Split as the dictionary's roots were, with as many consonants in each onset as a word can start with. */
  const parsed = sample.map(({ lexical }) => syllabify(lexical.root.flatMap(({ onset, nucleus, coda }) =>
    [...arpabet(onset), ...arpabet(nucleus, "0"), ...arpabet(coda)]), cmuOnsets));
  const meetings = (syllables: readonly SoundSyllable[]) => syllables.slice(1).map(({ onset }, i) => ({ coda: syllables[i].coda, onset }));

  // Counts in the audited CMU root ledger by syllables in the root. Five and up are pooled.
  const sibilants = { words: [1, 15644, 9152, 4450, 1802], S: [0, 73, 55, 24, 6], Z: [0, 29, 14, 8, 1] };
  const stops = {
    words: [11622, 15644, 9152, 4450, 1802],
    hits: {
      "M|T": [0, 4, 4, 0, 0], "T|P": [0, 9, 3, 0, 0], "D|G": [0, 3, 0, 0, 0], "M|D": [0, 3, 1, 0, 0], "N|P": [0, 15, 9, 3, 1],
      "T|K": [0, 14, 4, 0, 0], "N|K": [0, 32, 36, 39, 17], "N|G": [0, 9, 6, 1, 2], "NG|K": [0, 97, 31, 13, 7], "NG|G": [0, 101, 42, 9, 0],
    },
  };
  /** How many of the sample's roots would have a join at the dictionary's rate. */
  const expectedAt = (hits: readonly number[], words: readonly number[]) =>
    parsed.reduce((sum, { length }) => sum + hits[Math.min(length, 5) - 1] / words[Math.min(length, 5) - 1], 0);

  it.each(["S", "Z"] as const)("put %s before another consonant about as often as English roots", (sound) => {
    const actual = parsed.filter((syllables) => meetings(syllables).some(({ coda, onset }) => coda.at(-1) === sound && onset.length > 0)).length;
    const ratio = actual / expectedAt(sibilants[sound], sibilants.words);
    expect(ratio).toBeGreaterThanOrEqual(0.5);
    expect(ratio).toBeLessThanOrEqual(2);
  });

  // N|K runs at about 67% of the reference and N|G at about 53% (#670). Most reference hits are
  // prefixed words (encamp, engulf), and a generated prefix is not part of the root this counts.
  it.each(Object.entries(stops.hits))("join %s near the English rate (#499, #540)", (pair, hits) => {
    const actual = parsed.filter((syllables) => meetings(syllables).some(({ coda, onset }) =>
      coda.length === 1 && onset.length === 1 && `${coda[0]}|${onset[0]}` === pair)).length;
    // Fails three Poisson standard deviations outside half to double the English rate.
    const [low, high] = [0.5, 2].map((factor) => factor * expectedAt(hits, stops.words));
    expect(actual).toBeGreaterThanOrEqual(low - 3 * Math.sqrt(low));
    expect(actual).toBeLessThanOrEqual(high + 3 * Math.sqrt(high));
  });
});
