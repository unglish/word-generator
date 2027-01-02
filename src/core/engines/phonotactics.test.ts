/** Roots drawn from weights and sound rules alone, with one stress rule for every root. */
import { describe, expect, it } from "vitest";
import type { FixedStressRule, LanguageConfig, PhonologyConfig, PhonotacticRootConfig, RootRules, Weights } from "../../config/language.js";
import { createGenerator } from "../../index.js";
import { cvLanguage } from "../../test-support/cv-language.js";
import { writeSounds } from "../../test-support/sounds.js";
import type { Phoneme, Syllable, Word } from "../../types.js";

interface Changes {
  readonly stress?: FixedStressRule;
  readonly phonology?: Partial<PhonologyConfig>;
  readonly root?: Partial<RootRules & PhonotacticRootConfig>;
  readonly onsetLength?: Partial<RootRules["generationWeights"]["onsetLength"]>;
  readonly codaLength?: Partial<RootRules["generationWeights"]["codaLength"]>;
  /** The only root size, as syllables and sounds. */
  readonly size?: readonly [syllables: number, sounds: number];
  readonly morphology?: LanguageConfig["morphology"];
}
function language({ stress, phonology, root, onsetLength, codaLength, size: [syllables, sounds] = [2, 4], morphology }: Changes) {
  const config = cvLanguage(stress);
  const { generationWeights: weights } = config.root;
  const generationWeights = { onsetLength: { ...weights.onsetLength, ...onsetLength }, codaLength: { ...weights.codaLength, ...codaLength } };
  return createGenerator({
    ...config, morphology, rootLengths: { [sounds]: { [syllables]: 1 } },
    phonology: { ...config.phonology, ...phonology }, root: { ...config.root, generationWeights, ...root },
  });
}

/** The language's sounds with some of their features changed. */
const phonemes = (changes: Readonly<Record<string, Partial<Phoneme>>>): Phoneme[] =>
  cvLanguage().phonology.phonemes.map((phoneme) => ({ ...phoneme, ...changes[phoneme.sound] }));

/** A root without its stress, such as "ma.ku". */
const rootOf = ({ lexical }: Word) => writeSounds((lexical?.root ?? []).map((syllable) => ({ ...syllable, stress: undefined })));
const STRESS_LETTERS = new Map<Syllable["stress"], string>([["ˈ", "P"], ["ˌ", "S"], [undefined, "U"]]);
const stressOf = (syllables: readonly Syllable[] = []) => syllables.map(({ stress }) => STRESS_LETTERS.get(stress)).join("");
const repairsOf = (words: readonly Word[]) => words.flatMap(({ trace }) => trace?.repairs ?? []);

const always = (length: number): Weights<number> => [[length, 1]];
const noStressedA = { stressBans: { primaryBan: ["a"] } };
/** After /m/, only /a/. */
const maOnly = { codaConstraints: { wholeOnsetRimes: [{ onsets: [["m"]], nuclei: ["a"] }] } };
const suffixed = (written: string, [consonant, vowel]: readonly string[]): LanguageConfig["morphology"] => ({
  prefixes: [], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 }, suffixes: [{
    written, frequency: 1, sounds: [{ onset: [consonant], nucleus: [vowel], coda: [] }], stressEffect: { kind: "attract-preceding" },
  }],
});

describe("sounds and shapes", () => {
  it("come as often as their weights say", () => {
    const words = language({}).generateWords(2_000, { seed: 594 }).map(rootOf);
    expect(words.filter((word) => !/^[mk][au]\.[mk][au]$/.test(word))).toEqual([]);
    const share = words.filter((word) => word.startsWith("m")).length / words.length;
    expect(share).toBeGreaterThan(0.71);
    expect(share).toBeLessThan(0.79);
  });

  it("never come with a weight of zero, even when the root then misses its planned length", () => {
    const words = language({
      phonology: {
        phonemes: phonemes({ m: { startWord: 0 }, k: { midWord: 0 }, a: { nucleusWordPosition: { initial: 0, medial: 1, final: 0 } } }), checkedVowels: ["a"],
      },
      onsetLength: { followingNucleus: [[0, 0], [1, 1]] },
    }).generateWords(24, { seed: 91, syllableCount: 3 }).map(rootOf);
    expect(words.filter((word) => !/^k[au]\.m[au]\.mu$/.test(word))).toEqual([]);
  });

  it("go back to an earlier vowel that rules out every next onset", () => {
    const often = { phonemes: phonemes({ a: { nucleus: 1_000_000 } }) };
    const options = { seed: 86, trace: true };
    expect(rootOf(language({ phonology: often }).generateWord(options))).toMatch(/a\./);
    const codaConstraints = { bannedNucleusCodaCombinations: [{ nucleus: ["a"], coda: ["m", "k"], followingOnset: true }] };
    const word = language({ phonology: { ...often, codaConstraints } }).generateWord(options);
    expect(rootOf(word)).toMatch(/u\./);
    expect(repairsOf([word])).toEqual([]);
  });

  it("keep to every coda, join and rime rule without repairs, and stop where no root can", () => {
    const closed = (...bans: readonly (readonly [coda: string, onset: string])[]) => language({
      size: [2, 6], codaLength: { polysyllabicNonzero: always(1), zeroWeightMidWord: 0, zeroWeightEndOfWord: 0 },
      phonology: {
        clusterLimits: { maxOnset: 1, maxCoda: 1 },
        boundaryRules: [["m", "m"], ["k", "k"], ...bans].map(([coda, onset]) => ({ mode: "ban", coda: { sounds: [coda] }, onset: { sounds: [onset] } })),
        codaConstraints: {
          allowedFinal: ["m"], bannedNucleusCodaCombinations: [{ nucleus: ["a"], coda: ["m"] }], bannedOnsetRimeCombinations: [{ onsetFinal: ["k"], nucleus: ["u"] }],
        },
      },
    });
    const words = closed(["m", "k"]).generateWords(50, { seed: 7, trace: true });
    expect(words.map(rootOf).filter((word) => !/^(ma|mu|ka)k\.mum$/.test(word))).toEqual([]);
    expect(repairsOf(words)).toEqual([]);
    expect(() => closed(["m", "k"], ["k", "m"]).generateWord({ seed: 7 })).toThrow("allow no root with this many syllables: 2");
  });

  it("find the one onset and rime that can finish a root of listed clusters", () => {
    const clustered = (allowedFinal?: readonly string[]) => language({
      size: [1, 4], onsetLength: { monosyllabic: always(2) }, codaLength: { monosyllabicDefault: always(1) },
      phonology: {
        clusterLimits: { maxOnset: 2, maxCoda: 1, attestedOnsets: [["k", "m"]] },
        codaConstraints: { allowedFinal, wholeOnsetRimes: [{ onsets: [["k", "m"]], nuclei: ["u"], bannedCoda: ["m"] }] },
      },
    });
    expect(rootOf(clustered().generateWord({ seed: 23 }))).toBe("kmuk");
    expect(() => clustered(["m"]).generateWord({ seed: 23 })).toThrow("allow no root with this many syllables: 1.");
  });

  it("use the weights for an onset after a vowel only there", () => {
    const word = language({ size: [2, 3], onsetLength: { followingNucleus: always(0) } }).generateWord({ seed: 0, trace: true });
    expect(rootOf(word)).toMatch(/^[mk][au]\.[au]$/);
    expect(word.trace?.syllablePlans.map(({ onsetLength }) => onsetLength)).toEqual([1, 0]);
  });

  it("put only a listed consonant that leaves both vowels legal between two vowels", () => {
    const open = { size: [2, 2], onsetLength: { default: always(0), followingNucleus: always(0) } } as const;
    expect(rootOf(language(open).generateWord({ seed: 23 }))).toMatch(/^[au]\.[au]$/);
    const word = language({
      ...open, root: { hiatusPolicy: { planGuardProbability: 0, fallbackBridgeOnsets: [["k", 1], ["m", 1]] } },
      phonology: { codaConstraints: { bannedOnsetRimeCombinations: [{ onsetFinal: ["k"], nucleus: ["a", "u"] }] } },
    }).generateWord({ seed: 23, trace: true });
    expect(rootOf(word)).toMatch(/^[au]\.m[au]$/);
    expect(word.trace?.structural).toContainEqual({ event: "vowelHiatusFallback", inserted: "m", rightSyllableIndex: 1 });
  });
});

describe("one stress rule", () => {
  it.each([
    ["first", ["P", "PU", "PUU", "PUUU"]],
    ["last", ["P", "UP", "UUP", "UUUP"]],
    ["penultimate", ["P", "PU", "UPU", "UUPU"]],
    ["none", ["U", "UU", "UUU", "UUUU"]],
  ] as const)("puts %s stress on roots of any length", (stress, patterns) => {
    const words = patterns.map((_, i) => language({ stress }).generateWord({ seed: 42, syllableCount: i + 1, morphology: false, trace: true }));
    expect(words.map(({ lexical }) => stressOf(lexical?.root))).toEqual(patterns);
    expect(words.map(({ trace }) => trace?.stress)).toEqual(patterns.map(() => ({ rule: stress })));
  });

  it("finds sounds that can carry the stress where it has to be, and never moves it", () => {
    const words = language({ stress: "last", phonology: { ...noStressedA, ...maOnly } }).generateWords(50, { seed: 0, trace: true });
    expect(words.map(rootOf)).toContain("ma.ku");
    expect(words.map(rootOf).filter((word) => !word.endsWith(".ku"))).toEqual([]);
    expect(repairsOf(words)).toEqual([]);
    const noK = { phonemes: phonemes({ k: { midWord: 0 } }) };
    expect(() => language({ stress: "last", phonology: { ...noStressedA, ...maOnly, ...noK } }).generateWord({ seed: 0 })).toThrow("allow no root with this many syllables: 2");
  });

  it("drops an onset that allows no stressed vowel in a root of one syllable", () => {
    const words = language({ phonology: { ...noStressedA, ...maOnly } }).generateWords(20, { seed: 1, syllableCount: 1 });
    expect(new Set(words.map(rootOf))).toEqual(new Set(["ku"]));
  });

  it("needs no vowel that can be stressed when no syllable is", () => {
    const word = language({ stress: "none", phonology: { stressBans: { primaryBan: ["a", "u"] } } }).generateWord({ seed: 0, trace: true });
    expect(word.pronunciation).toMatch(/^[mk][au]\.[mk][au]$/);
    expect(repairsOf([word])).toEqual([]);
  });
});

describe("a suffix that moves the stress", () => {
  it.each(["first", "penultimate"] as const)("gets another root when no vowel can take it there, from %s stress", (stress) => {
    const phonology = { ...noStressedA, ...maOnly };
    const generator = language({ stress, phonology, morphology: suffixed("ku", ["k", "u"]) });
    expect(rootOf(generator.generateWord({ seed: 0, morphology: false }))).toBe("ku.ma");
    const word = generator.generateWord({ seed: 0, trace: true });
    expect(word.trace?.morphology?.stressRedraws).toBeGreaterThan(0);
    expect(rootOf(word)).toBe("ku.ku");
    expect(stressOf(word.lexical?.syllables)).toBe("SPU");
    expect(generator.generateWord({ seed: 0 }).lexical).toEqual(word.lexical);
    const words = generator.generateWords(200, { seed: 0 });
    expect(words.filter((other) => !rootOf(other).endsWith(".ku") || stressOf(other.lexical?.syllables).at(1) !== "P")).toEqual([]);
  });

  it("replaces a vowel only with one that the root could have had there", () => {
    // /i/ can stand anywhere, and /u/ only inside longer roots.
    const u = { startWord: 0, endWord: 0 };
    const withI = [...phonemes({ u }), ...phonemes({}).filter(({ sound }) => sound === "u").map((phoneme) => ({ ...phoneme, sound: "i" }))];
    const config = cvLanguage();
    const words = createGenerator({
      ...config, phonology: { ...config.phonology, ...noStressedA, phonemes: withI }, spelling: undefined, morphology: suffixed("ma", ["m", "a"]),
    }).generateWords(30, { seed: 1, trace: true });
    const repairs = repairsOf(words).filter(({ rule }) => rule === "repairFinalStressedNuclei");
    expect(new Set(repairs.map(({ after }) => after))).toEqual(new Set(["i"]));
    expect(words.map(rootOf).join(" ")).not.toContain("u");
  });
});
