import { runInNewContext } from "node:vm";
import { describe, it, expect } from "vitest";
import wordGenerator, { createGenerator } from "../index.js";
import { englishConfig } from "./english.js";
import {
  Affix,
  type BoundarySyllableCondition,
  LanguageConfig,
  type PhonologyConfig,
  computeSonorityLevels,
  expandClusterConstraintBans,
  resolveAspirationRules,
  validateConfig,
} from "./language.js";
import { VOICED_BONUS, TENSE_BONUS } from "./weights.js";
import { withPhonemeWeights } from "../test-support/phoneme-weights.js";
import { Phoneme } from "../types.js";

function rejectUnknownReads<T extends object>(settings: T): T {
  return new Proxy(settings, {
    get(target, property, receiver) {
      if (!Reflect.has(target, property)) throw new Error(`Unknown setting ${String(property)}`);
      return Reflect.get(target, property, receiver);
    },
  });
}

function viaGet<T extends object>(settings: T, ...keys: string[]): T {
  const target = { ...settings };
  for (const key of keys) Reflect.deleteProperty(target, key);
  return new Proxy(target, {
    get: (t, key) => Reflect.get(keys.includes(String(key)) ? settings : t, key),
  });
}

type Section = "phonology" | "root" | "targets" | "pronunciation" | "spelling";

/** A copy of `config` with some settings of one section replaced. */
function withSettings<K extends Section>(
  section: K,
  settings: Partial<LanguageConfig[K]>,
  config: LanguageConfig = englishConfig,
): LanguageConfig {
  return { ...config, [section]: { ...config[section], ...settings } };
}

/** Copies of a table's entry, each with a value missing, a count that is not one or a list where a record belongs. Tries the first two values at each level. */
function damage(entry: object): unknown[] {
  const copies = Object.entries(entry).slice(0, 2).flatMap(([key, value]) => {
    const inside = typeof value === "number" ? [-1, NaN, Infinity, "7"] : typeof value === "object" ? damage(value) : [];
    return [undefined, ...inside].map(item => Array.isArray(entry) ? entry.with(Number(key), item) : { ...entry, [key]: item });
  });
  return Array.isArray(entry) ? copies : [...copies, Object.values(entry)];
}

describe("LanguageConfig", () => {
  it("should construct a valid English config", () => {
    const config: LanguageConfig = englishConfig;
    expect(config.id).toBe("en");
    expect(config.name).toBe("English");
  });

  describe("phoneme inventory", () => {
    it("should have a non-empty phoneme list", () => {
      expect(englishConfig.phonology.phonemes.length).toBeGreaterThan(0);
    });

    it("should have phoneme maps for all syllable positions", () => {
      expect(englishConfig.phonology.phonemeMaps.onset.size).toBeGreaterThan(0);
      expect(englishConfig.phonology.phonemeMaps.nucleus.size).toBeGreaterThan(0);
      expect(englishConfig.phonology.phonemeMaps.coda.size).toBeGreaterThan(0);
    });

    it("should take the default export's phonemes beside its own maps", () => {
      const { phonemes } = wordGenerator.phonemes;
      expect(() => validateConfig(withSettings("phonology", { phonemes }))).not.toThrow();
    });
  });

  describe("phonotactic constraints", () => {
    it("should have invalidClusters arrays (may be empty when using feature-based constraints)", () => {
      expect(Array.isArray(englishConfig.phonology.invalidClusters.onset)).toBe(true);
      expect(Array.isArray(englishConfig.phonology.invalidClusters.coda)).toBe(true);
      expect(Array.isArray(englishConfig.phonology.invalidClusters.boundary)).toBe(true);
    });

    it("should store patterns as strings (JSON-serializable)", () => {
      for (const pattern of englishConfig.phonology.invalidClusters.onset) {
        expect(typeof pattern).toBe("string");
      }
    });

    it("should expand English boundary cluster rules to the expected banned pairs", () => {
      const expected = [
        // /ŋ/ before anything except /k/, /g/
        "ŋ|p",
        "ŋ|b",
        "ŋ|t",
        "ŋ|d",
        "ŋ|f",
        "ŋ|v",
        "ŋ|θ",
        "ŋ|ð",
        "ŋ|s",
        "ŋ|z",
        "ŋ|ʃ",
        "ŋ|ʒ",
        "ŋ|tʃ",
        "ŋ|dʒ",
        "ŋ|m",
        "ŋ|n",
        "ŋ|l",
        "ŋ|r",
        "ŋ|j",
        "ŋ|w",
        "ŋ|h",
        // /ʒ/ before stops
        "ʒ|p",
        "ʒ|b",
        "ʒ|t",
        "ʒ|d",
        "ʒ|k",
        "ʒ|g",
        // /ð/ before stops
        "ð|p",
        "ð|b",
        "ð|t",
        "ð|d",
        "ð|k",
        "ð|g",
        // Same-place stop sequences with opposite voicing
        "p|b",
        "b|p",
        "t|d",
        "d|t",
        "k|g",
        "g|k",
        // Bilabial nasal + velar stop
        "m|k",
        "m|g",
        // Illegal syllable-join clusters (#418)
        "z|ʃ",
        "ʃ|h",
        "k|tʃ",
        // Root voicing and onset restrictions (#485).
        "p|z",
        "t|z",
        "k|v",
        "t|v",
        "p|dʒ",
        "θ|d",
        "g|v",
        "z|dʒ",
        "v|ʃ",
        "m|dʒ",
        "n|ð",
        "l|ʒ",
        // Medial root coda /z/ before voiceless stops (#496).
        "z|p",
        "z|t",
        "z|k",
      ];
      const actual = expandClusterConstraintBans(englishConfig.phonology).map(
        ([coda, onset]) => `${coda}|${onset}`,
      );
      expect(actual).toEqual(expect.arrayContaining(expected));
      for (const pair of [
        "n|v", "l|v", "n|z", "m|z", "n|dʒ", "l|dʒ",
        "b|v", "d|v", "b|z", "d|z", "g|z", "b|dʒ", "d|dʒ",
        "b|s", "d|s", "s|b", "s|d", "s|g", "s|p", "s|t", "s|k",
      ]) {
        expect(actual).not.toContain(pair);
      }
    });

    it("should auto-ban new non-velar onsets after /ŋ/ while allowing new velar onsets", () => {
      const newPalatalStop: Phoneme = {
        sound: "c",
        mannerOfArticulation: "stop",
        placeOfArticulation: "palatal",
        voiced: false,
        onset: 10,
        coda: 0,
        startWord: 1,
        midWord: 1,
        endWord: 1,
      };
      const newVelarStop: Phoneme = {
        sound: "q",
        mannerOfArticulation: "stop",
        placeOfArticulation: "velar",
        voiced: false,
        onset: 10,
        coda: 0,
        startWord: 1,
        midWord: 1,
        endWord: 1,
      };
      const { phonology } = englishConfig;
      const onsetMap = new Map(phonology.phonemeMaps.onset);
      onsetMap.set(newPalatalStop.sound, [newPalatalStop]);
      onsetMap.set(newVelarStop.sound, [newVelarStop]);

      const phonologyWithExtraOnsets: PhonologyConfig = {
        ...phonology,
        phonemes: [...phonology.phonemes, newPalatalStop, newVelarStop],
        phonemeMaps: {
          ...phonology.phonemeMaps,
          onset: onsetMap,
        },
      };

      const expanded = new Set(
        expandClusterConstraintBans(phonologyWithExtraOnsets).map(
          ([coda, onset]) => `${coda}|${onset}`,
        ),
      );
      expect(expanded.has("ŋ|c")).toBe(true);
      expect(expanded.has("ŋ|q")).toBe(false);
    });
  });

  describe("sonority", () => {
    it("should reference shared weight constants for bonuses", () => {
      expect(englishConfig.phonology.sonorityHierarchy.voicedBonus).toBe(VOICED_BONUS);
      expect(englishConfig.phonology.sonorityHierarchy.tenseBonus).toBe(TENSE_BONUS);
    });

    it("should compute a level for every phoneme", () => {
      const levels = computeSonorityLevels(englishConfig);
      expect(levels.size).toBe(englishConfig.phonology.phonemes.length);
    });

    it("retains independently specified English sonority values", () => {
      for (const [sound, expected] of [
        ["p", 0.5],
        ["b", 1],
        ["i:", 10],
      ] as const) {
        const phoneme = englishConfig.phonology.phonemes.find((p) => p.sound === sound)!;
        expect(computeSonorityLevels(englishConfig).get(phoneme)).toBe(
          expected,
        );
      }
    });
    it("combines custom weights and bonuses with zero for missing categories", () => {
      const phoneme: Phoneme = {
        sound: "x",
        mannerOfArticulation: "stop",
        placeOfArticulation: "alveolar",
        voiced: true,
        tense: true,
        startWord: 1,
        midWord: 1,
        endWord: 1,
      };
      const hierarchy = {
        mannerOfArticulation: { stop: 7 },
        placeOfArticulation: { alveolar: 3 },
        voicedBonus: 2,
        tenseBonus: 5,
      };
      expect(
        computeSonorityLevels(withSettings("phonology", {
          phonemes: [phoneme],
          sonorityHierarchy: hierarchy,
        })).get(phoneme),
      ).toBe(17);
      expect(
        computeSonorityLevels(withSettings("phonology", {
          phonemes: [phoneme],
          sonorityHierarchy: {
            ...hierarchy,
            mannerOfArticulation: {},
            placeOfArticulation: {},
          },
        })).get(phoneme),
      ).toBe(7);
    });
  });

  describe("syllable structure", () => {
    it("should have English-appropriate structural limits", () => {
      expect(englishConfig.phonology.syllableStructure.maxOnsetLength).toBe(3);
      expect(englishConfig.phonology.syllableStructure.maxCodaLength).toBe(4);
      expect(englishConfig.phonology.syllableStructure.maxNucleusLength).toBe(1);
    });
  });

  describe("generation weights", () => {
    it("should have onset length distributions", () => {
      const { onsetLength } = englishConfig.root.generationWeights;
      expect(onsetLength.monosyllabic.length).toBeGreaterThan(0);
      expect(onsetLength.followingNucleus.length).toBeGreaterThan(0);
      expect(onsetLength.default.length).toBeGreaterThan(0);
    });

    it("should have coda length distributions", () => {
      const { codaLength } = englishConfig.root.generationWeights;
      expect(Object.keys(codaLength.monosyllabic).length).toBeGreaterThan(0);
      expect(codaLength.monosyllabicDefault.length).toBeGreaterThan(0);
      expect(codaLength.polysyllabicNonzero.length).toBeGreaterThan(0);
      expect(codaLength.zeroWeightEndOfWord).toBeGreaterThan(0);
      expect(codaLength.zeroWeightMidWord).toBeGreaterThan(0);
    });

    it("should have boundary policy values between 0 and 100", () => {
      const { boundaryPolicy } = englishConfig.root.generationWeights;
      for (const [key, value] of Object.entries(boundaryPolicy)) {
        expect(value, key).toBeGreaterThanOrEqual(0);
        expect(value, key).toBeLessThanOrEqual(100);
      }
    });
  });

  describe("top-down phoneme targeting", () => {
    it("defines a nonempty phoneme length distribution", () => {
      expect(englishConfig.targets.phonemeLengthWeights.length).toBeGreaterThan(0);
    });

    it("defines syllable weights for every fitted root phoneme length", () => {
      const { phonemeLengthWeights, phonemeToSyllableWeights } = englishConfig.targets;
      for (const [count] of phonemeLengthWeights) {
        expect(phonemeToSyllableWeights[count].length).toBeGreaterThan(0);
      }
    });

    it.each(["phonemeLengthWeights", "phonemeToSyllableWeights"] as const)(
      "generates with %s that rejects reads of unknown keys",
      (key) => {
        const config = withSettings("targets", {
          phonemeLengthWeights: [[7, 1]],
          phonemeToSyllableWeights: { 7: [[2, 1]] },
        });
        const targets = rejectUnknownReads({ ...config.targets, [key]: rejectUnknownReads(config.targets[key]) });
        const generator = createGenerator({ ...config, targets });
        const word = generator.generateWord({ seed: 42, morphology: false, trace: true });

        expect(word.trace?.targetPhonemeCount).toBe(7);
        expect(word.syllables).toHaveLength(2);
      },
    );
  });

  describe("stress", () => {
    it("should name no stress rules beside the fitted table", () => {
      expect(Object.keys(englishConfig.phonology.stress).sort()).toEqual(["fitted", "nucleus"]);
    });
  });

  describe("aspiration", () => {
    it("should define English aspiration rules", () => {
      expect(englishConfig.pronunciation.aspiration).toBeDefined();
      expect(
        englishConfig.pronunciation.aspiration!.targets.length,
      ).toBeGreaterThan(0);
      expect(
        englishConfig.pronunciation.aspiration!.rules.length,
      ).toBeGreaterThan(0);
    });

    it("should resolve default aspiration selectors and rules", () => {
      expect(resolveAspirationRules()).toMatchObject({
        enabled: true,
        targets: [
          {
            segment: "onset",
            index: 0,
            manner: ["stop"],
            voiced: false,
          },
        ],
        fallbackProbability: 30,
      });
      expect(resolveAspirationRules().rules.length).toBeGreaterThan(0);
    });
  });
});

describe("morphology config", () => {
  it("should exist and be enabled", () => {
    expect(englishConfig.morphology).toBeDefined();
    expect(englishConfig.morphology!.enabled).toBe(true);
  });

  it("should have 28 suffixes and 8 prefixes", () => {
    expect(englishConfig.morphology!.suffixes).toHaveLength(28);
    expect(englishConfig.morphology!.prefixes).toHaveLength(8);
  });

  it("uses counted templates across root syllable counts", () => {
    const weights = englishConfig.morphology!.templateWeights;
    const conditionals = Object.values(weights.byRootSyllables ?? {});
    expect(conditionals).toHaveLength(8);
    for (const template of ["bare", "suffixed", "prefixed", "both"] as const) {
      expect(weights[template]).toBe(conditionals.reduce((total, weights) => total + weights[template], 0));
    }
  });

  it("generates with template weights that reject reads of unknown keys", () => {
    const weights = rejectUnknownReads({ bare: 0, prefixed: 1, suffixed: 0, both: 0, byRootSyllables: {} });
    const generator = createGenerator({
      ...englishConfig,
      morphology: { ...englishConfig.morphology!, templateWeights: weights },
    });
    const word = generator.generateWord({ seed: 42, morphology: true, trace: true });
    expect(word.trace?.morphology?.template).toBe("prefixed");
  });

  it("all affixes should have syllables defined", () => {
    for (const affix of [
      ...englishConfig.morphology!.prefixes,
      ...englishConfig.morphology!.suffixes,
    ]) {
      expect(
        affix.syllables,
        `${affix.written} missing syllables`,
      ).toBeDefined();
    }
  });

  it("should have allomorphs on -ed and -s", () => {
    const ed = englishConfig.morphology!.suffixes.find(
      (s) => s.written === "ed",
    );
    const s = englishConfig.morphology!.suffixes.find((s) => s.written === "s");
    expect(ed?.allomorphs).toBeDefined();
    expect(ed!.allomorphs!.length).toBeGreaterThan(0);
    expect(s?.allomorphs).toBeDefined();
    expect(s!.allomorphs!.length).toBeGreaterThan(0);
  });
});

describe("validateConfig", () => {
  it.each([
    [{}, /exactly one/],
    [{ rule: "first", ...englishConfig.phonology.stress }, /exactly one/],
    [{ rule: "middle" }, /stress\.rule must be one of/],
    [{ rule: "none", primary: "first" }, /unsupported field "primary"/],
    [{ rule: "last", nucleus: null }, /stress\.nucleus must be/],
    [{ rule: "last", nucleus: { stressedNucleusBan: [0] } }, /stressedNucleusBan/],
    [{ fitted: null, nucleus: {} }, /must be a fitted stress table/],
  ] as const)("rejects an invalid stress setting %#", (stress, message) => {
    const config = withSettings("phonology", { stress: stress as never });
    expect(() => validateConfig(config)).toThrow(message);
    expect(() => createGenerator(config)).toThrow(message);
  });

  it("reads a stress rule from a getter and treats absent optional settings as omitted", () => {
    const last = { rule: "last" } as const;
    for (const stress of [viaGet(last, "rule"), rejectUnknownReads(last)]) {
      const generator = createGenerator(withSettings("phonology", { stress }));
      const word = generator.generateWord({ seed: 42, syllableCount: 2, morphology: false, trace: true });
      expect(word.trace?.stressRule).toBe("last");
      expect(word.lexical!.root.map(s => s.stress)).toEqual([undefined, "ˈ"]);
    }
  });

  it("rejects missing root sound tables, tables of another version, and tables that lack a part", () => {
    const { fittedRoots, ...root } = englishConfig.root;
    const cases: [unknown, string][] = [
      [undefined, "fittedRoots must be"],
      [{ ...fittedRoots, version: "e2-engine-tables-v1" }, "fittedRoots must be"],
      [{ ...fittedRoots, nucleusByOnset: undefined, onsetByPrev: undefined }, "fittedRoots has no onsetByPrev, nucleusByOnset"],
      [{ ...fittedRoots, onsetByPos: {} }, "fittedRoots has no onsetByPos.mono, onsetByPos.init, onsetByPos.medial, onsetByPos.final"],
      [{ ...fittedRoots, rimeByPos: { ...fittedRoots.rimeByPos, mono: [] } }, "fittedRoots has no rimeByPos.mono"],
      [{ ...fittedRoots, rimeByPosStress: {} }, "fittedRoots has no rimeByPosStress"],
      [{ ...fittedRoots, onsetByPos: { ...fittedRoots.onsetByPos, mono: [{ outcome: "k", weight: 0 }] } }, "fittedRoots.onsetByPos[\"mono\"]"],
      [{ ...fittedRoots, rootEndings: 7 }, "fittedRoots.rootEndings must be a table"],
    ];
    for (const [tables, message] of cases) {
      expect(() => validateConfig({ ...englishConfig, root: { ...root, fittedRoots: tables } } as LanguageConfig)).toThrow(message);
    }
  });

  it("rejects damage inside any of the root sound tables", () => {
    const { version, source, ...parts } = englishConfig.root.fittedRoots;
    for (const [part, entries] of Object.entries(parts)) {
      const [key, entry] = Object.entries<object>(entries)[0];
      for (const damaged of damage(entry)) {
        const fittedRoots = { version, source, ...parts, [part]: { ...entries, [key]: damaged } };
        expect(() => validateConfig(withSettings("root", { fittedRoots } as never))).toThrow(`fittedRoots.${part}["${key}"]`);
      }
    }
  });

  it("rejects missing spelling tables, tables of another version or from different fits, and tables that lack a part", () => {
    const { fittedSpellings, ...spelling } = englishConfig.spelling;
    const { bigrams, trigrams, joins } = fittedSpellings;
    const source = { ...bigrams.source, alignedDigest: "another fit" };
    const cases: [unknown, string][] = [
      [undefined, "fittedSpellings.bigrams"],
      [{ bigrams, joins }, "fittedSpellings.trigrams"],
      [{ ...fittedSpellings, joins: { ...joins, version: "fitted-pair-join-v0" } }, "fittedSpellings.joins"],
      [{ ...fittedSpellings, joins: { ...joins, source } }, "different fits"],
      [{ ...fittedSpellings, trigrams: { ...trigrams, source } }, "different fits"],
      [{ ...fittedSpellings, trigrams: { ...trigrams, pairCount: 1 } }, "different fits"],
      [{ ...fittedSpellings, bigrams: { ...bigrams, follows: undefined } }, "fittedSpellings.bigrams has no follows"],
      [{ ...fittedSpellings, trigrams: { ...trigrams, histories: undefined } }, "fittedSpellings.trigrams has no histories"],
      [{ ...fittedSpellings, joins: { ...joins, source: undefined } }, "fittedSpellings.joins has no source"],
      [{ ...fittedSpellings, bigrams: { ...bigrams, follows: bigrams.follows.slice(1) } }, "bigrams.follows must have a row for each pair"],
      [{ ...fittedSpellings, trigrams: { ...trigrams, histories: [] } }, "trigrams.follows must have a row for each history"],
    ];
    for (const [tables, message] of cases) {
      expect(() => validateConfig({ ...englishConfig, spelling: { ...spelling, fittedSpellings: tables } } as LanguageConfig)).toThrow(message);
    }
  });

  it("rejects damage inside any of the spelling tables", () => {
    const { fittedSpellings } = englishConfig.spelling;
    const { bigrams, trigrams, joins } = fittedSpellings;
    const [[window, contexts]] = Object.entries(joins.windows);
    const oneCountEach = Object.fromEntries(Object.keys(contexts).map((context) => [context, [1]]));
    const cases: [object, string][] = [
      [{ bigrams: { ...bigrams, pairs: bigrams.pairs.with(1, null!) } }, "bigrams.pairs[\"1\"]"],
      ...damage(bigrams.follows[1]).map((row): [object, string] =>
        [{ bigrams: { ...bigrams, follows: bigrams.follows.with(1, row as number[]) } }, "bigrams.follows[\"1\"]"]),
      [{ trigrams: { ...trigrams, histories: trigrams.histories.with(1, bigrams.pairs.length) } }, "trigrams.histories[\"1\"]"],
      [{ trigrams: { ...trigrams, follows: trigrams.follows.with(1, trigrams.follows[1].slice(1)) } }, "trigrams.follows[\"1\"]"],
      ...[...damage(contexts), oneCountEach].map((damaged): [object, string] =>
        [{ joins: { ...joins, windows: { ...joins.windows, [window]: damaged } } }, `joins.windows["${window}"]`]),
    ];
    for (const [change, place] of cases) {
      expect(() => validateConfig(withSettings("spelling", { fittedSpellings: { ...fittedSpellings, ...change } } as never)))
        .toThrow(`fittedSpellings.${place}`);
    }
  });

  it("should pass for the English config", () => {
    expect(() => validateConfig(englishConfig)).not.toThrow();
  });

  it("rejects missing rule entries before generation and names their index", () => {
    const morphology = structuredClone(englishConfig.morphology!);
    morphology.suffixes[0].morphophonemicRules = new Array(1);
    const boundary = structuredClone(englishConfig.morphology!);
    boundary.suffixes[0].boundaryTransforms = new Array(1);
    const pronunciation = structuredClone(englishConfig.pronunciation);
    pronunciation.vowelReduction!.rules[0].codaModifiers = new Array(1);
    const cases: [string, LanguageConfig][] = [
      ["rootRepairs[0]", withSettings("root", { rootRepairs: new Array(1) })],
      ["medialCodaDrops[0]", withSettings("root", { medialCodaDrops: new Array(1) })],
      ["medialOnsetAlternations[0]", withSettings("root", { medialOnsetAlternations: new Array(1) })],
      ["unstressedRootNuclei.initial[0]", withSettings("root", { unstressedRootNuclei: { initial: new Array(1), final: [] } })],
      ["unstressedRootNuclei.finalByCoda[0]", withSettings("root", { unstressedRootNuclei: { initial: [], final: [], finalByCoda: new Array(1) } })],
      ["morphology.suffixes[0].morphophonemicRules[0]", { ...englishConfig, morphology }],
      ["morphology.suffixes[0].boundaryTransforms[0]", { ...englishConfig, morphology: boundary }],
      ["pronunciation.vowelReduction.rules[0].codaModifiers[0]", { ...englishConfig, pronunciation }],
    ];
    for (const [path, config] of cases) {
      expect(() => validateConfig(config), path).toThrow(path);
      expect(() => createGenerator(config), path).toThrow(path);
    }
  });

  it.each(["source", "target"])("rejects a non-string unstressed nucleus %s", (key) => {
    const rule = { source: "æ", target: "ə", probability: 100, [key]: 1 };
    expect(() => validateConfig(withSettings("root", {
      unstressedRootNuclei: { initial: [rule], final: [] },
    } as never))).toThrow("unstressedRootNuclei.initial[0] must name two different non-empty sounds");
  });

  it("rejects retired gapSpellings even when empty or supplied through a spread", () => {
    const rule = { name: "x", phonemes: ["k", "s"], replacement: "x", targetLayer: "grapheme" };
    for (const gapSpellings of [[], [rule]]) {
      const config = { ...englishConfig, gapSpellings };
      expect(() => validateConfig(config)).toThrow("gapSpellings was removed");
      expect(() => createGenerator(config)).toThrow("gapSpellings was removed");
    }
  });

  it("directs a forbidOpenCheckedFinal override to checkedVowels", () => {
    for (const forbidOpenCheckedFinal of [true, false]) {
      expect(() => validateConfig({ ...englishConfig, forbidOpenCheckedFinal } as LanguageConfig))
        .toThrow(/forbidOpenCheckedFinal was removed.*checkedVowels/);
    }
  });

  it("rejects a checked vowel the inventory lacks", () => {
    expect(() => validateConfig(withSettings("phonology", { checkedVowels: ["ɒ"] }))).toThrow("checkedVowels contains unknown phoneme \"ɒ\"");
  });

  it.each([
    ["graphemes", [{ phoneme: "ɜ", form: "ir", frequency: 200 }]],
    ["graphemeMaps", {}],
  ] as const)("directs a spread %s override to fallbackSpellings", (key, value) => {
    const config = { ...englishConfig, [key]: value };
    for (const check of [validateConfig, createGenerator]) {
      expect(() => check(config)).toThrow(new RegExp(`${key} was removed.*fallbackSpellings`));
    }
  });

  it("uses the default engine and writer when a strict config omits both", () => {
    const root = { ...englishConfig.root };
    const spelling = { ...englishConfig.spelling };
    delete root.engine;
    delete spelling.writer;
    const config = { ...englishConfig, root: rejectUnknownReads(root), spelling: rejectUnknownReads(spelling) };
    const options = { seed: 42, trace: true };
    const word = createGenerator(rejectUnknownReads(config)).generateWord(options);
    expect(word).toEqual(createGenerator(englishConfig).generateWord(options));
  });

  it.each([{}, { finalProbability: 100 }])("applies a strict vowel reduction rule without coda modifiers (%j)", (options) => {
    const config = structuredClone(englishConfig);
    config.pronunciation.vowelReduction = {
      enabled: true, reduceSecondaryStress: false,
      rules: [rejectUnknownReads({ source: "ɪ", target: "ə", probability: 100, ...options })],
    };
    const word = createGenerator(config).generateWord({ seed: 259, syllableCount: 2, morphology: false, trace: true });
    expect(word.lexical!.syllables[1].nucleus[0].sound).toBe("ɪ");
    expect(word.syllables[1].coda[0].sound).toBe("dʒ");
    expect(word.syllables[1].nucleus[0]).toMatchObject({ sound: "ə", reduced: true });
  });

  it("allows a strict config to omit fallbackSpellings when the writer covers every sound", () => {
    const config = structuredClone(englishConfig);
    config.morphology = undefined;
    config.phonology.phonemes = config.phonology.phonemes.filter(p => p.sound !== "ɜ");
    config.phonology.phonemeMaps.nucleus.delete("ɜ");
    delete config.spelling.fallbackSpellings;
    const strict = rejectUnknownReads({ ...config, spelling: rejectUnknownReads(config.spelling) });
    const options = { seed: 42, trace: true };
    expect(createGenerator(strict).generateWord(options)).toEqual(createGenerator(config).generateWord(options));
  });

  it("checks fallback spellings before a rare sound can reach the writer", () => {
    const invalid = { "ɜ": ["ir"] };
    const cases = [
      invalid,
      Object.create(invalid),
      Object.defineProperty({}, "ɜ", { value: invalid["ɜ"] }),
      viaGet(invalid, "ɜ"),
    ];
    for (const fallbackSpellings of cases) {
      for (const check of [validateConfig, createGenerator]) {
        expect(() => check(withSettings("spelling", { fallbackSpellings }))).toThrow(/fallbackSpellings\["ɜ"\].*non-empty spelling/);
      }
    }
  });

  it("uses the migrated custom spelling for a sound outside the fitted table", () => {
    const forms = { "ɜ": "ir" };
    // English never draws this sound, so leave stress repair no other vowel to pick.
    const { stress } = englishConfig.phonology;
    const stressedNucleusBan = [...englishConfig.phonology.phonemeMaps.nucleus.keys()].filter(sound => sound !== "ɜ");
    const config = withSettings("phonology", { stress: { ...stress, nucleus: { ...stress.nucleus, stressedNucleusBan } } });
    for (const fallbackSpellings of [forms, Object.create(forms), viaGet(forms, "ɜ"), rejectUnknownReads(forms)]) {
      const generator = createGenerator(withSettings("spelling", { fallbackSpellings }, config));
      const word = generator.generateWord({ seed: 3, syllableCount: 1, morphology: false, trace: true });
      expect(word.written.clean).toContain("ir");
      expect(word.trace!.graphemeSelections).toContainEqual(expect.objectContaining({ phoneme: "ɜ", emitted: "ir" }));
    }
  });

  it.each(["coda", "onset"] as const)("rejects falsy non-array %s sounds before they can match every sound", (side) => {
    for (const sounds of [false, 0, "", null]) {
      const rule = { mode: "ban" as const, coda: {}, onset: {}, [side]: { sounds } };
      const config = { ...englishConfig, phonology: { ...englishConfig.phonology, clusterConstraint: { ...englishConfig.phonology.clusterConstraint!, rules: [rule] } } };
      for (const check of [validateConfig, createGenerator]) {
        expect(() => check(config)).toThrow(`clusterConstraint.rules[0].${side}.sounds must be an array`);
      }
    }
  });

  it("requires a syllable-join relation to be an object with recognized fields", () => {
    const config = structuredClone(englishConfig);
    const rule = config.phonology.clusterConstraint!.rules![0];
    Object.assign(rule, { relation: "any" });
    expect(() => validateConfig(config)).toThrow("clusterConstraint.rules[0].relation must be an object");
    Object.assign(rule, { relation: { voice: "same" } });
    expect(() => createGenerator(config)).toThrow("clusterConstraint.rules[0].relation has unsupported field \"voice\"");
  });

  it.each([
    [{ place: "same" }, [["m", "b"], ["m", "p"]]],
    [{ voiced: "same" }, [["m", "b"], ["n", "b"]]],
  ] as const)("applies a strict syllable-join relation with just %j", (relation, expected) => {
    const config = structuredClone(englishConfig);
    config.phonology.clusterConstraint = {
      repair: "drop-coda",
      rules: [{ mode: "ban", coda: { sounds: ["m", "n"] }, onset: { sounds: ["b", "p"] }, relation: rejectUnknownReads(relation) }],
    };
    validateConfig(config);
    expect(expandClusterConstraintBans(config.phonology)).toEqual(expected);
  });

  it.each(["place", "voiced"] as const)("rejects invalid syllable-join relations for %s", (key) => {
    for (const value of ["any", "", false, 0, null]) {
      const rule = { mode: "ban" as const, coda: {}, onset: {}, relation: { [key]: value } };
      const config = { ...englishConfig, phonology: { ...englishConfig.phonology, clusterConstraint: { ...englishConfig.phonology.clusterConstraint!, rules: [rule] } } };
      for (const check of [validateConfig, createGenerator]) {
        expect(() => check(config)).toThrow(`clusterConstraint.rules[0].relation.${key} must be "same", "different" or omitted`);
      }
    }
  });

  it("distinguishes an empty cluster sound list from an omitted list", () => {
    const bans = (sounds?: string[]) => {
      const rule = { mode: "ban" as const, coda: { sounds }, onset: { sounds: ["t"] } };
      const config = { ...englishConfig, phonology: { ...englishConfig.phonology, clusterConstraint: { ...englishConfig.phonology.clusterConstraint!, rules: [rule] } } };
      validateConfig(config);
      return expandClusterConstraintBans(config.phonology);
    };
    expect(bans([])).toEqual([]);
    expect(bans()).toContainEqual(["k", "t"]);
  });

  it("rejects a retired nucleus boost on plain objects and through a proxy", () => {
    const { stress } = englishConfig.phonology;
    const old = { ...stress.nucleus, unstressedNucleusBoost: { "ə": 2 } };
    for (const nucleus of [old, viaGet(old, "unstressedNucleusBoost")]) {
      const config = withSettings("phonology", { stress: { ...stress, nucleus } });
      for (const check of [validateConfig, createGenerator]) {
        expect(() => check(config)).toThrow(/phonology\.stress\.nucleus.*unstressedNucleusBoost/);
      }
    }
  });

  it("rejects retired settings supplied only by a proxy get trap", () => {
    const { spelling: { writtenFormConstraints: constraints }, phonology: { syllableStructure }, morphology } = englishConfig;
    const rule = { ...constraints!.letterContexts![0], onsetBefore: ["eɪ"] };
    const structure = viaGet({ ...syllableStructure, letterLengthTargets: {} }, "letterLengthTargets");
    const templateWeights = viaGet({ ...morphology!.templateWeights, lexicon: {} }, "lexicon");
    const cases: [string, LanguageConfig][] = [
      ["gapSpellings", viaGet({ ...englishConfig, gapSpellings: [] }, "gapSpellings")],
      ["clusterWeights", viaGet({ ...englishConfig, clusterWeights: { onset: { "s,t": 0 } } }, "clusterWeights")],
      ["graphemes", viaGet({ ...englishConfig, graphemes: [] }, "graphemes")],
      ["onsetBefore", {
        ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints: { ...constraints, letterContexts: [viaGet(rule, "onsetBefore")] } },
      }],
      ["letterLengthTargets", { ...englishConfig, phonology: { ...englishConfig.phonology, syllableStructure: structure } }],
      ["templateWeights.lexicon", { ...englishConfig, morphology: { ...morphology!, templateWeights } }],
    ];
    for (const [key, config] of cases) {
      expect(() => validateConfig(config), key).toThrow(`${key} was removed`);
      expect(() => createGenerator(config), key).toThrow(`${key} was removed`);
    }
  });

  it("generates with omitted root settings on joint-rime-onset when the config rejects unknown reads", () => {
    const rootEngine = "joint-rime-onset";
    const onsetLength = { ...englishConfig.root.generationWeights.onsetLength };
    const codaLength = { ...englishConfig.root.generationWeights.codaLength };
    delete onsetLength.rootInitial;
    delete codaLength.rootFinal;
    const generationWeights = { ...englishConfig.root.generationWeights, onsetLength, codaLength };
    const config = withSettings("root", { engine: rootEngine, generationWeights });
    delete config.root.rootRepetition;
    delete config.root.unstressedRootNuclei;

    const strictRoot = rejectUnknownReads({
      ...config.root,
      generationWeights: {
        ...generationWeights,
        onsetLength: rejectUnknownReads(onsetLength),
        codaLength: rejectUnknownReads(codaLength),
      },
    });
    const options = { seed: 42, morphology: true, trace: true };
    expect(createGenerator({ ...config, root: strictRoot }).generateWord(options)).toEqual(createGenerator(config).generateWord(options));
  });

  it.each([[null], [false], [0], ["x"], [[]]])("rejects %j for an optional root setting before generating", (value) => {
    const { onsetLength, codaLength } = englishConfig.root.generationWeights;
    const malformed = [
      { ...englishConfig, root: { ...englishConfig.root, generationWeights: { ...englishConfig.root.generationWeights, onsetLength: { ...onsetLength, rootInitial: value } } } },
      { ...englishConfig, root: { ...englishConfig.root, generationWeights: { ...englishConfig.root.generationWeights, codaLength: { ...codaLength, rootFinal: value } } } },
      { ...englishConfig, root: { ...englishConfig.root, rootRepetition: value } },
      { ...englishConfig, root: { ...englishConfig.root, unstressedRootNuclei: value } },
    ] as unknown as LanguageConfig[];
    for (const config of malformed) {
      expect(() => createGenerator(config)).toThrow(/must be an object or omitted/);
    }
  });

  it("uses root settings a config supplies through a get trap on joint-rime-onset", () => {
    const rootEngine = "joint-rime-onset";
    const config = withSettings("root", { engine: rootEngine });
    const { onsetLength, codaLength } = config.root.generationWeights;
    const proxied = viaGet({
      ...config.root,
      generationWeights: {
        ...config.root.generationWeights,
        onsetLength: viaGet(onsetLength, "rootInitial"),
        codaLength: viaGet(codaLength, "rootFinal"),
      },
    }, "rootRepetition", "unstressedRootNuclei");
    expect("rootRepetition" in proxied).toBe(false);
    for (const seed of [4, 42]) {
      const options = { seed, morphology: true, trace: true };
      expect(createGenerator({ ...config, root: proxied }).generateWord(options)).toEqual(createGenerator(config).generateWord(options));
    }
  });

  describe("hardLetters validation", () => {
    const withHardC = (patch: Record<string, unknown>): LanguageConfig => {
      const rules = englishConfig.spelling.writtenFormConstraints!.hardLetters!;
      return {
        ...englishConfig,
        spelling: {
          ...englishConfig.spelling,
          writtenFormConstraints: {
            ...englishConfig.spelling.writtenFormConstraints,
            hardLetters: [{ ...rules[0], ...patch }],
          },
        },
      };
    };

    it("accepts the English rule", () => {
      expect(() => validateConfig(englishConfig)).not.toThrow();
    });

    it("rejects an unknown phoneme", () => {
      expect(() => validateConfig(withHardC({ phoneme: "not-a-phoneme" }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).phoneme contains unknown phoneme \"not-a-phoneme\"",
      );
    });

    it("rejects a multi-letter softBefore entry", () => {
      expect(() => validateConfig(withHardC({ softBefore: ["e", "ie"] }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).softBefore must list single letters",
      );
    });

    it("rejects a missing softBefore letter", () => {
      expect(() => validateConfig(withHardC({ softBefore: new Array(1) }))).toThrow(".softBefore");
    });

    it("rejects a multi-letter letter entry", () => {
      expect(() => validateConfig(withHardC({ letter: "ck" }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).letter must list single letters",
      );
    });
  });

  it.each([
    [{ wordStartOnly: [{ letters: "", sound: "z" }] }, "wordStartOnly[0].letters"],
    [{ wordStartOnly: [{ letters: "x", sound: "?" }] }, "wordStartOnly[0].sound contains unknown phoneme"],
    [{ initialSpellings: [{ letters: "", sound: "f" }] }, "initialSpellings[0].letters"],
    [{ initialSpellings: [{ letters: "ph", sound: "?" }] }, "initialSpellings[0].sound contains unknown phoneme"],
    [{ initialSpellings: [{ letters: "kh", sound: "k", avoid: [""] }] }, "initialSpellings[0].avoid"],
    [{ initialSpellings: [{ letters: "ph", sound: "f", mostShare: { oneSyllable: 7 } }] }, "mostShare.oneSyllable must be a share between 0 and 1"],
    [{ initialSpellings: [{ letters: "ph", sound: "f", mostShare: { longer: "" } }] }, "mostShare.longer must be a share between 0 and 1"],
    [{ initialSpellings: [{ letters: "ph", sound: "f", mostShare: 0.1 }] }, "mostShare must be an object"],
    [{ initialSpellings: [{ letters: "ph", sound: "f", mostShare: { short: 0.1 } }] }, "mostShare has unsupported field \"short\""],
  ])("rejects a start-of-word rule that cannot apply: %j", (rules, message) => {
    const writtenFormConstraints = { ...englishConfig.spelling.writtenFormConstraints, ...rules };
    expect(() => validateConfig({ ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints } } as LanguageConfig)).toThrow(message);
  });

  it("takes the spellings that a start-of-word rule avoids in any order", () => {
    const initialSpellings = [{ letters: "kh", sound: "k", avoid: ["c", "ch"] }];
    expect(() => validateConfig({ ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints: { initialSpellings } } })).not.toThrow();
  });

  describe("letterContexts validation", () => {
    const withLetterContext = (patch: Record<string, unknown>): LanguageConfig => ({
      ...englishConfig,
      spelling: {
        ...englishConfig.spelling,
        writtenFormConstraints: {
          ...englishConfig.spelling.writtenFormConstraints,
          letterContexts: [
            { name: "hard-ch", phoneme: "k", forms: ["ch"], hardBefore: [], atRootEnd: true, ...patch },
          ],
        },
      },
    });

    it("accepts a rule that flags only atRootEnd with empty hardBefore", () => {
      expect(() => validateConfig(withLetterContext({}))).not.toThrow();
    });

    it.each(["forms", "hardBefore"])("rejects a missing entry in %s", (key) => {
      expect(() => validateConfig(withLetterContext({ [key]: new Array(1) }))).toThrow("." + key);
    });

    it("rejects an old onsetBefore rule instead of applying it to every vowel", () => {
      const config = withLetterContext({
        name: "hard-c-onset", forms: ["k"], hardBefore: ["a", "o", "u"], onsetBefore: ["eɪ", "ɚ"],
      });
      expect(() => validateConfig(config)).toThrow("writtenFormConstraints.letterContexts[0] (hard-c-onset).onsetBefore was removed");
      expect(() => createGenerator(config)).toThrow("onsetBefore was removed");
    });

    it("rejects a non-boolean atRootEnd", () => {
      expect(() => validateConfig(withLetterContext({ atRootEnd: "yes" }))).toThrow(
        "writtenFormConstraints.letterContexts[0] (hard-ch).atRootEnd must be a boolean",
      );
    });

    it("rejects empty hardBefore when atRootEnd is omitted", () => {
      expect(() => validateConfig(withLetterContext({ atRootEnd: undefined, hardBefore: [] }))).toThrow(
        "writtenFormConstraints.letterContexts[0] (hard-ch).hardBefore must list single letters",
      );
    });

    it("accepts a rule with only hardBeforeSounds, and rejects an empty or unknown one", () => {
      const soundRule = (hardBeforeSounds: string[]) => withLetterContext({ atRootEnd: undefined, hardBeforeSounds });
      expect(() => validateConfig(soundRule(["j"]))).not.toThrow();
      expect(() => validateConfig(soundRule([]))).toThrow("(hard-ch).hardBefore must list single letters");
      expect(() => validateConfig(soundRule(["?"]))).toThrow("(hard-ch).hardBeforeSounds contains unknown phoneme");
    });

    it("accepts a rule with only hardBeforeLast, and rejects an empty or multi-letter one", () => {
      const lastRule = (hardBeforeLast: string[]) => withLetterContext({ atRootEnd: undefined, hardBeforeLast });
      expect(() => validateConfig(lastRule(["p"]))).not.toThrow();
      expect(() => validateConfig(lastRule([]))).toThrow("(hard-ch).hardBefore must list single letters");
      expect(() => validateConfig(lastRule(["ph"]))).toThrow("(hard-ch).hardBeforeLast must list single letters");
    });

    it("accepts a rule with only hardAfterConsonantBefore, and rejects an empty or unknown one", () => {
      const clusterRule = (hardAfterConsonantBefore: string[]) => withLetterContext({ atRootEnd: undefined, hardAfterConsonantBefore });
      expect(() => validateConfig(clusterRule(["u"]))).not.toThrow();
      expect(() => validateConfig(clusterRule([]))).toThrow("(hard-ch).hardBefore must list single letters");
      expect(() => validateConfig(clusterRule(["?"]))).toThrow("(hard-ch).hardAfterConsonantBefore contains unknown phoneme");
    });

    it("accepts a rule with only hardExceptBeforeSounds, and rejects an empty or unknown one", () => {
      const exceptRule = (hardExceptBeforeSounds: string[]) => withLetterContext({ atRootEnd: undefined, hardExceptBeforeSounds });
      expect(() => validateConfig(exceptRule(["s"]))).not.toThrow();
      expect(() => validateConfig(exceptRule([]))).toThrow("(hard-ch).hardExceptBeforeSounds must be nonempty");
      expect(() => validateConfig(exceptRule(["?"]))).toThrow("(hard-ch).hardExceptBeforeSounds contains unknown phoneme");
    });

    it("rejects multi-letter entries in hardBefore", () => {
      expect(() => validateConfig(withLetterContext({ hardBefore: ["ei"] }))).toThrow(
        "writtenFormConstraints.letterContexts[0] (hard-ch).hardBefore must list single letters",
      );
    });
  });

  it.each([0, -1, Infinity, NaN])("rejects a medial coda multiplier of %s", (medialCodaMultiplier) => {
    const config = withPhonemeWeights(englishConfig, (phoneme) =>
      phoneme.sound === "z" ? { ...phoneme, medialCodaMultiplier } : phoneme,
    );
    expect(() => validateConfig(config)).toThrow(
      "medialCodaMultiplier must be a finite number > 0",
    );
  });

  it("should throw when a phonemeMap references a phoneme not in phonemes[]", () => {
    const bad = {
      ...englishConfig,
      phonology: { ...englishConfig.phonology, phonemes: [] },
    };
    expect(() => validateConfig(bad)).toThrow("not found in phonemes[]");
  });

  it("rejects an out-of-range aspiration probability", () => {
    const config = structuredClone(englishConfig);
    config.pronunciation.aspiration!.rules[0].probability = 101;
    expect(() => validateConfig(config)).toThrow(
      "pronunciation.aspiration.rules[0].probability is 101, must be in [0, 100]",
    );
  });

  it.each([
    ["targets[0].sounds", "sounds", "tʃ"],
    ["targets[0].manner", "manner", "stop"],
    ["targets[0].place", "place", "alveolar"],
    ["rules[0].when.previousCodaSounds", "previousCodaSounds", "tʃ"],
  ])("rejects a string in aspiration.%s before splitting it into characters", (path, key, value) => {
    const config = structuredClone(englishConfig);
    const aspiration = config.pronunciation.aspiration!;
    const selector = key === "previousCodaSounds" ? aspiration.rules[0].when : aspiration.targets[0];
    Object.assign(selector, { [key]: value });
    const message = `pronunciation.aspiration.${path} must be an array`;
    expect(() => validateConfig(config)).toThrow(message);
    expect(() => createGenerator(config)).toThrow(message);
    expect(() => resolveAspirationRules(aspiration)).toThrow(message);
  });

  it("keeps an affricate as one aspiration target", () => {
    const config = structuredClone(englishConfig);
    config.pronunciation.aspiration!.targets = [{ segment: "onset", sounds: ["tʃ"] }];
    config.pronunciation.aspiration!.rules = [{ id: "initial", when: { wordInitial: true }, probability: 100 }];
    const word = createGenerator(config).generateWord({ seed: 1, morphology: false, trace: true });
    expect(word.pronunciation).toBe("ˈtɚˌtaɪz");
    expect(word.trace!.structural).toContainEqual(expect.objectContaining({
      event: "aspirationDecision", syllableIndex: 0, targetPhoneme: null, applied: false,
    }));
  });

  it("rejects an empty aspiration target list of sounds", () => {
    const config = structuredClone(englishConfig);
    config.pronunciation.aspiration!.targets = [{ segment: "onset", sounds: [] }];
    expect(() => validateConfig(config)).toThrow("pronunciation.aspiration.targets[0].sounds must not be empty");
  });

  it.each(["onset", "nucleus"] as const)("rejects an unknown aspiration target in the %s", (segment) => {
    const config = structuredClone(englishConfig);
    config.pronunciation.aspiration!.targets = [{ segment, sounds: ["not-a-phoneme"] }];
    expect(() => validateConfig(config)).toThrow(
      "pronunciation.aspiration.targets[0].sounds contains unknown phoneme \"not-a-phoneme\"",
    );
  });

  it("rejects an unknown previous coda in an aspiration rule", () => {
    const config = structuredClone(englishConfig);
    config.pronunciation.aspiration!.rules[0].when = { previousCodaSounds: ["not-a-phoneme"] };
    expect(() => validateConfig(config)).toThrow(
      "pronunciation.aspiration.rules[0].when.previousCodaSounds contains unknown phoneme \"not-a-phoneme\"",
    );
  });

  it("should throw when pronunciation config is missing", () => {
    const bad = {
      ...englishConfig,
      pronunciation: undefined as unknown as typeof englishConfig.pronunciation,
    };
    expect(() => validateConfig(bad)).toThrow(
      "pronunciation config is required",
    );
  });

  it("should throw when a boundary policy value is out of range", () => {
    const bad = {
      ...englishConfig,
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          boundaryPolicy: {
            ...englishConfig.root.generationWeights.boundaryPolicy,
            risingCodaDrop: 101,
          },
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "generationWeights.boundaryPolicy.risingCodaDrop is 101, must be in [0, 100]",
    );
  });

  it.each([
    ["a one-syllable root", { 1: { 0: { "": 1 } } }, /vowelPairs\.1\.0 must describe a polysyllabic root/],
    ["a pair outside the root", { 3: { 1: { "3": 1 } } }, /vowelPairs\.3\.1 has impossible pairs "3"/],
    ["pairs out of order", { 4: { 1: { "2,1": 1 } } }, /impossible pairs "2,1"/],
    ["more consonant boundaries than consonants", { 3: { 1: { "": 1 } } }, /impossible pairs ""/],
    ["consonants with no boundary left for them", { 2: { 1: { "1": 1 } } }, /impossible pairs "1"/],
    ["a count that is not positive", { 2: { 1: { "": 0 } } }, /vowelPairs\.2\.1 count for ""/],
  ])("rejects a vowel pair table with %s", (_, vowelPairs, message) => {
    expect(() => validateConfig({
      ...englishConfig, root: { ...englishConfig.root, hiatusPolicy: { ...englishConfig.root.hiatusPolicy!, vowelPairs } },
    })).toThrow(message);
  });

  it("should throw when hiatusPolicy bridge uses unknown phoneme", () => {
    const bad = {
      ...englishConfig,
      root: {
        ...englishConfig.root,
        hiatusPolicy: {
          ...englishConfig.root.hiatusPolicy!,
          fallbackBridgeOnsets: [["not-a-phoneme", 100] as [string, number]],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "hiatusPolicy.fallbackBridgeOnsets contains unknown phoneme \"not-a-phoneme\"",
    );
  });

  it("should throw when morphology boundary bridge weight is invalid", () => {
    const bad = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        boundaryPolicy: {
          ...englishConfig.morphology!.boundaryPolicy!,
          fallbackBridgeOnsets: [["h", 0] as [string, number]],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.boundaryPolicy.fallbackBridgeOnsets weight for \"h\" must be a finite number > 0",
    );
  });

  function withIng(rules: Pick<Affix, "boundaryTransforms" | "morphophonemicRules">) {
    const suffix: Affix = {
      type: "suffix", written: "ing", phonemes: ["ɪ", "ŋ"], syllableCount: 1, stressEffect: "none", frequency: 1,
      syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }],
      ...rules,
    };
    return createGenerator({
      ...englishConfig,
      morphology: {
        enabled: true, prefixes: [], suffixes: [suffix],
        templateWeights: { bare: 0, both: 0, prefixed: 0, suffixed: 1 },
      },
    });
  }

  it("checks the syllable a sound rule asks for", () => {
    const soften = { name: "soften", replaceSound: "s" };
    expect(() => withIng({ morphophonemicRules: [{ ...soften, boundarySyllable: [{ stress: ["unstressed"], coda: { sounds: ["k"] } }] }] })).not.toThrow();
    expect(() => withIng({ morphophonemicRules: [{ ...soften, boundarySyllable: [{ coda: { sounds: ["zz"] } }] }] }))
      .toThrow(/morphophonemicRules\[0\]\.boundarySyllable\[0\]\.coda.*"zz"/);
  });

  it("accepts a syllable weight only on a suffix that attracts stress, with known vowels", () => {
    const configFor = (settings: Partial<Affix>) => {
      const morphology = englishConfig.morphology!;
      return { ...englishConfig, morphology: { ...morphology, suffixes: morphology.suffixes.map((s) => s.written === "ive" ? { ...s, ...settings } : s) } };
    };
    expect(() => validateConfig(configFor({ skipLightSyllable: { longVowels: ["i:"] } }))).not.toThrow();
    expect(() => validateConfig(configFor({ skipLightSyllable: { longVowels: ["i:"] }, stressEffect: "none" }))).toThrow(/attract-preceding/);
    expect(() => validateConfig(configFor({ skipLightSyllable: { longVowels: ["zz"] } }))).toThrow(/unknown phoneme "zz"/);
    expect(() => validateConfig(configFor({ skipLightSyllable: { longVowels: ["i:"], rhoticVowels: ["zz"] } }))).toThrow(/unknown phoneme "zz"/);
  });

  it("accepts a distant-stress rule only on a suffix that keeps the root's stress", () => {
    const weight = { longVowels: ["i:"] };
    const withDistant = (settings: Partial<Affix>) => () => withIng({ pullDistantStress: { beyond: 2, weight }, ...settings });
    expect(withDistant({})).not.toThrow();
    expect(withDistant({ stressEffect: "attract-preceding" })).toThrow(/pullDistantStress needs a suffix with stressEffect "none"/);
    expect(withDistant({ pullDistantStress: { beyond: 0, weight } })).toThrow(/beyond must be a positive integer/);
    expect(withDistant({ pullDistantStress: { beyond: 2, weight: { longVowels: ["zz"] } } })).toThrow(/pullDistantStress\.weight.*"zz"/);
  });

  it("applies a strict boundary transform with only the required settings", () => {
    const transform = rejectUnknownReads({ name: "double-b", match: /b$/, replace: "bb" });
    const word = withIng({ boundaryTransforms: [transform] }).generateWord({ seed: 198, trace: true });
    expect(word.trace!.baseSpelling!.surface).toBe("fib");
    expect(word.written.clean).toBe("fibbing");
  });

  it.each([
    { stress: [] },
    { nucleus: { sounds: [] } },
    { coda: { sounds: [] } },
    { coda: { manner: [] } },
    { coda: { place: [] } },
  ])("treats an empty transform selector as matching nothing (%o)", (condition) => {
    const transform = { name: "double-b", match: /b$/, replace: "bb" };
    const spell = (...boundarySyllable: BoundarySyllableCondition[]) =>
      withIng({ boundaryTransforms: [{ ...transform, boundarySyllable }] }).generateWord({ seed: 198, trace: true });
    const word = spell(condition);
    expect(word.trace!.baseSpelling!.surface).toBe("fib");
    expect(word.written.clean).toBe("fibing");
    expect(spell(condition, { coda: { sounds: ["b"] } }).written.clean).toBe("fibbing");
  });

  describe.each(["boundary", "morphophonemic"])("%s rewrite patterns", (kind) => {
    function expectDoubling(match: RegExp, replace: string, frozen = true) {
      match.lastIndex = 3;
      if (frozen) Object.freeze(match);
      const generator = withIng(kind === "boundary"
        ? { boundaryTransforms: [{ name: "double", match, replace }] }
        : { morphophonemicRules: [{ name: "double", writtenMatch: match, writtenReplace: replace }] });
      const word = generator.generateWord({ seed: 198, trace: true });
      expect(word.trace!.baseSpelling!.surface).toBe("fib");
      expect(word.written.clean).toBe("fibbing");
      expect(generator.generateWord({ seed: 198 }).written).toEqual(word.written);
      expect(match.lastIndex).toBe(3);
    }

    // Like Babel's helper, this supplies a group absent from the pattern source.
    class NamedCapture extends RegExp {
      readonly group: string = "last";

      override exec(input: string) {
        const result = super.exec(input);
        if (result) result.groups = { [this.group]: result[1] };
        return result;
      }
    }

    it("preserves named captures supplied by the subclass", () => {
      expectDoubling(new NamedCapture(/([a-z])$/gi), "$<last>$<last>");
    });

    it.each([false, true])("keeps the configured capture name even when a copy has the same flags (frozen=%s)", (frozen) => {
      class Capture extends NamedCapture {
        constructor(pattern: RegExp, override readonly group: string) { super(pattern); }
      }
      expectDoubling(new Capture(/([bpt])$/g, "ending"), "$<ending>$<ending>", frozen);
    });

    it("preserves a private capture name without a copy constructor", () => {
      class Ending extends RegExp {
        #group: string;
        constructor(letters: string[], group: string) {
          super(`([${letters.join("")}])$`, "g");
          this.#group = group;
        }

        override exec(input: string) {
          const result = super.exec(input);
          if (result) result.groups = { [this.#group]: result[1] };
          return result;
        }
      }
      expectDoubling(new Ending(["b", "p", "t"], "ending"), "$<ending>$<ending>", false);
    });

    it("accepts a constructor that requires a list of letters", () => {
      class Ending extends NamedCapture {
        constructor(letters: string[], override readonly group: string) { super(`([${letters.join("")}])$`, "g"); }
      }
      expectDoubling(new Ending(["b", "p", "t"], "ending"), "$<ending>$<ending>");
    });

    it("keeps the pattern when a foreign constructor interpolates its argument", () => {
      const match: RegExp = runInNewContext(`
        class Ending extends RegExp {
          constructor(letter) { super("(" + letter + ")$", "g"); }
        }
        new Ending("b")
      `);
      expectDoubling(match, "$1$1");
    });
  });

  it("restores the caller's match position when an affix filter throws", () => {
    const affixMatch = /^i/y;
    affixMatch.lastIndex = 2;
    affixMatch.exec = function (input) {
      RegExp.prototype.exec.call(this, input);
      throw new Error("affix filter failed");
    };
    const generator = withIng({ boundaryTransforms: [{ name: "double-b", match: /b$/, replace: "bb", affixMatch }] });
    expect(() => generator.generateWord({ seed: 198 })).toThrow("affix filter failed");
    expect(affixMatch.lastIndex).toBe(2);
  });

  it.each(["boundary", "morphophonemic"])("accepts a frozen %s rewrite pattern from another realm", (kind) => {
    const match: RegExp = runInNewContext("/g$/");
    match.lastIndex = 1;
    Object.freeze(match);
    const generator = withIng(kind === "boundary"
      ? { boundaryTransforms: [{ name: "double-g", match, replace: "gg", affixMatch: runInNewContext("/^i/") }] }
      : { morphophonemicRules: [{ name: "double-g", writtenMatch: match, writtenReplace: "gg" }] });
    const word = generator.generateWord({ seed: 3, trace: true });
    expect(word.trace!.baseSpelling!.surface).toBe("fug");
    expect(word.written.clean).toBe("fugging");
    expect(match.lastIndex).toBe(1);
  });

  it("rejects a lookalike pattern and unknown sounds in a boundary transform", () => {
    const config = structuredClone(englishConfig);
    const rule = config.morphology!.suffixes[0].boundaryTransforms![0];
    const path = "morphology.suffixes[0].boundaryTransforms[0]";
    rule.boundarySyllable = [{ nucleus: { sounds: ["unknown"] } }];
    expect(() => validateConfig(config)).toThrow(`${path}.boundarySyllable[0].nucleus.sounds contains unknown phoneme`);
    delete rule.boundarySyllable;
    Object.assign(rule, { match: { [Symbol.toStringTag]: "RegExp", source: "p$" } });
    expect(() => validateConfig(config)).toThrow(`${path} must provide a match pattern`);
  });

  it("should throw when a morphophonemic rule uses an unknown replacement phoneme", () => {
    const bad: LanguageConfig = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        suffixes: englishConfig.morphology!.suffixes.map((suffix) =>
          suffix.written === "ity"
            ? {
              ...suffix,
              morphophonemicRules: [
                {
                  name: "bad-replacement",
                  phonologicalCondition: {
                    position: "preceding",
                    place: ["velar"],
                  },
                  replaceSound: "not-a-phoneme",
                },
              ],
            }
            : suffix,
        ),
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      /morphology\.suffixes\[\d+\]\.morphophonemicRules\[0\]\.replaceSound contains unknown phoneme "not-a-phoneme"/,
    );
  });

  it("should throw when a suffix morphophonemic rule uses following-position conditions", () => {
    const bad: LanguageConfig = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        suffixes: englishConfig.morphology!.suffixes.map((suffix) =>
          suffix.written === "ity"
            ? {
              ...suffix,
              morphophonemicRules: [
                {
                  name: "bad-position",
                  phonologicalCondition: {
                    position: "following",
                    place: ["velar"],
                  },
                  replaceSound: "s",
                },
              ],
            }
            : suffix,
        ),
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      /morphology\.suffixes\[\d+\]\.morphophonemicRules\[0\]\.phonologicalCondition\.position must be "preceding"/,
    );
  });

  it("should throw when suffixed template weight is enabled without suffixes", () => {
    const bad = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        suffixes: [],
        templateWeights: { bare: 0, suffixed: 100, prefixed: 0, both: 0 },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.templateWeights.suffixed requires a positive-weight suffix",
    );
  });

  it("should throw when prefixed template weight is enabled without prefixes", () => {
    const bad = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        prefixes: [],
        templateWeights: { bare: 0, suffixed: 0, prefixed: 100, both: 0 },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.templateWeights.prefixed requires a positive-weight prefix",
    );
  });

  it("should throw when enabled morphology has zero total template weight", () => {
    const bad = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 0 },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.templateWeights total weight must be a finite number > 0",
    );
  });

  it("should throw when a morphology template weight is negative", () => {
    const bad = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        templateWeights: { bare: 100, suffixed: 0, prefixed: -1, both: 0 },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.templateWeights.prefixed must be a finite number >= 0",
    );
  });

  it("should throw when a morphology template weight is not finite", () => {
    const bad = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        templateWeights: {
          bare: 100,
          suffixed: 0,
          prefixed: Number.POSITIVE_INFINITY,
          both: 0,
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.templateWeights.prefixed must be a finite number >= 0",
    );
  });

  it("should throw when phonemeLengthWeights is empty", () => {
    const bad = {
      ...englishConfig,
      targets: { ...englishConfig.targets, phonemeLengthWeights: [] },
    };
    expect(() => validateConfig(bad)).toThrow(
      "phonemeLengthWeights is required",
    );
  });

  it("should throw when phonemeToSyllableWeights entry is missing for a configured phoneme length", () => {
    const bad = {
      ...englishConfig,
      targets: { ...englishConfig.targets, phonemeToSyllableWeights: { ...englishConfig.targets.phonemeToSyllableWeights } },
    };
    delete bad.targets.phonemeToSyllableWeights[6];
    expect(() => validateConfig(bad)).toThrow(
      "phonemeToSyllableWeights.6 is required because phonemeLengthWeights includes 6",
    );
  });
});

describe("aspiration resolution ownership", () => {
  it("treats empty rule lists as defaults while preserving false and zero", () => {
    const defaults = resolveAspirationRules();
    expect(
      resolveAspirationRules({
        enabled: false,
        targets: [],
        rules: [],
        fallbackProbability: 0,
      }),
    ).toEqual({ ...defaults, enabled: false, fallbackProbability: 0 });
  });
  it("does not share nested selector or condition arrays with its inputs", () => {
    const input = {
      enabled: true,
      targets: [{ segment: "onset" as const, sounds: ["p"] }],
      rules: [
        { id: "test", probability: 10, when: { previousCodaSounds: ["s"] } },
      ],
      fallbackProbability: 0,
    };
    const resolved = resolveAspirationRules(input);
    resolved.targets[0].sounds!.push("t");
    resolved.rules[0].when.previousCodaSounds!.push("z");
    expect(input.targets[0].sounds).toEqual(["p"]);
    expect(input.rules[0].when.previousCodaSounds).toEqual(["s"]);
    const defaults = resolveAspirationRules();
    defaults.targets.length = 0;
    expect(resolveAspirationRules().targets.length).toBeGreaterThan(0);
  });
});

describe("affix open-final nucleus replacements", () => {
  const withEdRule = (patch: Record<string, unknown>): LanguageConfig => ({
    ...englishConfig,
    morphology: {
      ...englishConfig.morphology!,
      suffixes: englishConfig.morphology!.suffixes.map((suffix) =>
        suffix.written === "ed"
          ? {
            ...suffix,
            openFinalNucleusReplacements: [
              {
                sources: ["ə"],
                stress: ["unstressed"] as const,
                replacements: [["i:", 63], ["ɚ", 37]] as const,
                ...patch,
              },
            ],
          }
          : suffix,
      ),
    },
  });

  it("rejects openFinalNucleusReplacements on prefixes", () => {
    const bad: LanguageConfig = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        prefixes: englishConfig.morphology!.prefixes.map((prefix, index) =>
          index === 0
            ? {
              ...prefix,
              openFinalNucleusReplacements: [{ sources: ["ə"], replacements: [["i:", 1]] }],
            }
            : prefix,
        ),
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "morphology.prefixes[0].openFinalNucleusReplacements is only supported on suffixes",
    );
  });

  it.each([
    [{ sources: [] }, /\.sources must be a non-empty array/],
    [{ sources: [""] }, /\.sources must be an array of non-empty strings/],
    [{ stress: [] }, /\.stress must be a non-empty array/],
    [{ stress: ["bad"] }, /\.stress has invalid level "bad"/],
    [{ replacements: [] }, /\.replacements must be a non-empty array/],
    [{ replacements: [["", 1]] }, /\.replacements contains an empty sound/],
    [{ replacements: [["i:", -1]] }, /\.replacements weight for "i:" must be a finite number >= 0/],
    [{ replacements: [["i:", 0]] }, /\.replacements total weight must be a finite number > 0/],
    [{ replacements: [["ə", 1, ["?"]]] }, /\.replacements coda for "ə" contains unknown phoneme "\?"/],
    [{ probability: -1 }, /\.probability is -1, must be in \[0, 100\]/],
    [{ probability: 101 }, /\.probability is 101, must be in \[0, 100\]/],
  ])("rejects malformed suffix rule %o", (patch, message) => {
    expect(() => validateConfig(withEdRule(patch))).toThrow(message);
  });
});

describe("affix syllable stress and allomorph conditions", () => {
  const suffixIndex = (written: string) =>
    englishConfig.morphology!.suffixes.findIndex((suffix) => suffix.written === written);
  const prefixIndex = (written: string) =>
    englishConfig.morphology!.prefixes.findIndex((prefix) => prefix.written === written);
  const withAffix = (
    type: "prefixes" | "suffixes",
    index: number,
    patch: (affix: Affix) => Record<string, unknown>,
  ): LanguageConfig => ({
    ...englishConfig,
    morphology: {
      ...englishConfig.morphology!,
      [type]: englishConfig.morphology![type].map((affix, i) =>
        i === index ? { ...affix, ...patch(affix) } : affix),
    },
  });
  const ary = suffixIndex("ary");
  const withAryVariant = (variant: Record<string, unknown>): LanguageConfig =>
    withAffix("suffixes", ary, () => ({
      allomorphs: [{ phonemes: ["ɚ", "i:"], syllableCount: 2, ...variant }],
    }));

  it("accepts the English -ary and -ory boundary-syllable allomorphs", () => {
    const suffixes = englishConfig.morphology!.suffixes;
    for (const written of ["ary", "ory"]) {
      const affix = suffixes[suffixIndex(written)];
      expect(affix.syllables![0].stress).toBe("secondary");
      expect(affix.allomorphs![0].boundarySyllable).toEqual({ stress: ["primary", "secondary"] });
    }
    expect(() => validateConfig(englishConfig)).not.toThrow();
  });

  it("rejects an affix syllable stress other than secondary", () => {
    const bad = withAffix("suffixes", ary, (affix) => ({
      syllables: [{ ...affix.syllables![0], stress: "primary" }, affix.syllables![1]],
    }));
    expect(() => validateConfig(bad)).toThrow(
      `morphology.suffixes[${ary}].syllables[0].stress must be "secondary" or omitted`,
    );
  });

  it("rejects an allomorph syllable stress other than secondary", () => {
    const bad = withAryVariant({
      boundarySyllable: { stress: ["primary"] },
      syllables: [{ onset: [], nucleus: ["ɚ"], coda: [], stress: "tertiary" }],
    });
    expect(() => validateConfig(bad)).toThrow(
      `morphology.suffixes[${ary}].allomorphs[0].syllables[0].stress must be "secondary" or omitted`,
    );
  });

  it("rejects an allomorph with neither a phonological nor a boundary-syllable condition", () => {
    expect(() => validateConfig(withAryVariant({}))).toThrow(
      `morphology.suffixes[${ary}].allomorphs[0] must define phonologicalCondition, boundarySyllable, or both`,
    );
  });

  it.each([
    [{ stress: [] }, /\.allomorphs\[0\]\.boundarySyllable\.stress must be a non-empty array/],
    [{ stress: ["loud"] }, /\.allomorphs\[0\]\.boundarySyllable\.stress has invalid level "loud"/],
    [{ nucleus: { sounds: [] } }, /\.allomorphs\[0\]\.boundarySyllable\.nucleus\.sounds must be a non-empty array/],
    [{ nucleus: { sounds: ["q!"] } }, /\.allomorphs\[0\]\.boundarySyllable\.nucleus\.sounds contains unknown phoneme "q!"/],
    [{ coda: { manner: [] } }, /\.allomorphs\[0\]\.boundarySyllable\.coda\.manner must be a non-empty array/],
  ])("rejects malformed boundarySyllable %o", (boundarySyllable, message) => {
    expect(() => validateConfig(withAryVariant({ boundarySyllable }))).toThrow(message);
  });

  it("rejects a suffix allomorph conditioned on the following phoneme", () => {
    const bad = withAryVariant({ phonologicalCondition: { position: "following", voiced: true } });
    expect(() => validateConfig(bad)).toThrow(
      `morphology.suffixes[${ary}].allomorphs[0].phonologicalCondition.position must be "preceding"`,
    );
  });

  it("rejects a prefix allomorph conditioned on the preceding phoneme", () => {
    const index = prefixIndex("in");
    const bad = withAffix("prefixes", index, (affix) => ({
      allomorphs: affix.allomorphs!.map((variant, i) =>
        i === 0
          ? { ...variant, phonologicalCondition: { ...variant.phonologicalCondition!, position: "preceding" } }
          : variant),
    }));
    expect(() => validateConfig(bad)).toThrow(
      `morphology.prefixes[${index}].allomorphs[0].phonologicalCondition.position must be "following"`,
    );
  });

  it("validates an allomorph's phonological condition", () => {
    const bad = withAryVariant({ phonologicalCondition: { position: "preceding", manner: [] } });
    expect(() => validateConfig(bad)).toThrow(
      `morphology.suffixes[${ary}].allomorphs[0].phonologicalCondition.manner must not be empty`,
    );
  });

  it("accepts the English host conditions on the 15 Latinate vowel-initial suffixes", () => {
    const hosted = englishConfig.morphology!.suffixes.filter((suffix) => suffix.hostCondition !== undefined && /^[aeiou]/.test(suffix.written));
    expect(hosted.map((suffix) => suffix.written).sort()).toEqual(
      ["al", "ary", "ation", "ery", "ial", "ian", "ism", "ist", "ition", "ity", "ive", "ize", "ory", "ous", "ution"],
    );
    expect(new Set(hosted.map((suffix) => suffix.hostCondition))).toEqual(
      new Set([[{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }]]),
    );
    expect(() => validateConfig(englishConfig)).not.toThrow();
  });

  describe.each([
    ["prefixes", prefixIndex("un")],
    ["suffixes", ary],
  ] as const)("hostCondition on %s", (type, index) => {
    const withHost = (hostCondition: unknown) => withAffix(type, index, () => ({ hostCondition }));
    const label = `morphology.${type}[${index}].hostCondition`;

    it.each(["", "  ", 1, null])("rejects hostGroup %o", (hostGroup) => {
      expect(() => validateConfig(withAffix(type, index, () => ({ hostGroup }))))
        .toThrow(`morphology.${type}[${index}].hostGroup must be a non-empty string`);
    });

    it("accepts conditions on stress, nucleus or coda", () => {
      expect(() => validateConfig(withHost([{ stress: ["primary"] }, { nucleus: { sounds: ["ɚ"] } }, { coda: {} }])))
        .not.toThrow();
    });

    it.each([[[]], [{}], ["closed"]])("rejects %o as not a non-empty array", (hostCondition) => {
      expect(() => validateConfig(withHost(hostCondition))).toThrow(`${label} must be a non-empty array when provided`);
    });

    it("rejects a condition that names nothing", () => {
      expect(() => validateConfig(withHost([{ coda: {} }, {}]))).toThrow(
        `${label}[1] must specify at least one of stress, nucleus, or coda`,
      );
    });

    it("rejects a null or array entry in hostCondition", () => {
      for (const entry of [null, []]) {
        expect(() => validateConfig(withHost([entry]))).toThrow(
          `${label}[0] must specify at least one of stress, nucleus, or coda`,
        );
      }
    });

    it.each([
      [{ stress: [] }, "[0].stress must be a non-empty array"],
      [{ stress: ["loud"] }, "[0].stress has invalid level \"loud\""],
      [{ nucleus: "ɚ" }, "[0].nucleus must be an object"],
      [{ nucleus: ["ɚ"] }, "[0].nucleus must be an object"],
      [{ nucleus: null }, "[0] must specify at least one of stress, nucleus, or coda"],
      [{ nucleus: "" }, "[0] must specify at least one of stress, nucleus, or coda"],
      [{ nucleus: { voiced: "yes" } }, "[0].nucleus.voiced must be boolean"],
      [{ coda: "t" }, "[0].coda must be an object"],
      [{ coda: ["t"] }, "[0].coda must be an object"],
      [{ coda: null }, "[0] must specify at least one of stress, nucleus, or coda"],
      [{ coda: "" }, "[0] must specify at least one of stress, nucleus, or coda"],
      [{ coda: { voiced: 1 } }, "[0].coda.voiced must be boolean"],
      [{ nucleus: { sounds: [] } }, "[0].nucleus.sounds must be a non-empty array"],
      [{ nucleus: { sounds: ["q!"] } }, "[0].nucleus.sounds contains unknown phoneme \"q!\""],
      [{ coda: { manner: [] } }, "[0].coda.manner must be a non-empty array"],
    ])("rejects malformed condition %o", (condition, message) => {
      expect(() => validateConfig(withHost([condition]))).toThrow(`${label}${message}`);
    });
  });

  it("rejects removed mode-profile keys with migration errors", () => {
    const cases: Array<[string, LanguageConfig, string]> = [
      [
        "rootInitialByMode",
        {
          ...englishConfig,
          root: {
            ...englishConfig.root,
            generationWeights: {
              ...englishConfig.root.generationWeights,
              onsetLength: { ...englishConfig.root.generationWeights.onsetLength, rootInitialByMode: { lexicon: {} } },
            },
          },
        } as unknown as LanguageConfig,
        "generationWeights.onsetLength.rootInitialByMode was removed",
      ],
      [
        "rootFinalByMode",
        {
          ...englishConfig,
          root: {
            ...englishConfig.root,
            generationWeights: {
              ...englishConfig.root.generationWeights,
              codaLength: { ...englishConfig.root.generationWeights.codaLength, rootFinalByMode: { lexicon: {} } },
            },
          },
        } as unknown as LanguageConfig,
        "generationWeights.codaLength.rootFinalByMode was removed",
      ],
      [
        "rootRepetition.mode",
        {
          ...englishConfig,
          root: { ...englishConfig.root, rootRepetition: { ...englishConfig.root.rootRepetition, mode: "text" } },
        } as unknown as LanguageConfig,
        "rootRepetition.mode was removed",
      ],
      [
        "unstressedRootNuclei.mode",
        {
          ...englishConfig,
          root: { ...englishConfig.root, unstressedRootNuclei: { ...englishConfig.root.unstressedRootNuclei, mode: "lexicon" } },
        } as unknown as LanguageConfig,
        "unstressedRootNuclei.mode was removed",
      ],
      [
        "morphology.templateWeights.lexicon",
        {
          ...englishConfig,
          morphology: {
            ...englishConfig.morphology!,
            templateWeights: { lexicon: englishConfig.morphology!.templateWeights },
          },
        } as unknown as LanguageConfig,
        "morphology.templateWeights.lexicon was removed",
      ],
      [
        "morphology.templateWeights.text",
        {
          ...englishConfig,
          morphology: {
            ...englishConfig.morphology!,
            templateWeights: { text: englishConfig.morphology!.templateWeights },
          },
        } as unknown as LanguageConfig,
        "morphology.templateWeights.text was removed",
      ],
      [
        "morphology.prefixes[0].frequencyByMode",
        {
          ...englishConfig,
          morphology: {
            ...englishConfig.morphology!,
            prefixes: [
              { ...englishConfig.morphology!.prefixes[0], frequencyByMode: { lexicon: 10, text: 10 } },
              ...englishConfig.morphology!.prefixes.slice(1),
            ],
          },
        } as unknown as LanguageConfig,
        "morphology.prefixes[0].frequencyByMode was removed",
      ],
    ];
    for (const [name, cfg, message] of cases) {
      expect(() => validateConfig(cfg), name).toThrow(message);
    }
  });

  it("rejects retired rule-stress, clusterWeights, and letter-length band keys", () => {
    for (const [key, value] of [
      ["strategy", "ot"],
      ["primary", { type: "penultimate" }],
      ["secondary", { enabled: true }],
      ["rhythmic", { enabled: true }],
      ["syllableWeight", {}],
    ] as const) {
      const rules = { ...englishConfig.phonology.stress, [key]: value };
      for (const stress of [rules, viaGet(rules, key)]) {
        const cfg = withSettings("phonology", { stress });
        expect(() => validateConfig(cfg), `stress.${key}`).toThrow(
          `phonology.stress.fitted replaces the stress rules, so phonology.stress.${key} cannot be set with it`,
        );
      }
    }

    expect(() => validateConfig({
      ...englishConfig,
      clusterWeights: { onset: { "s,t": 0 } },
    } as unknown as LanguageConfig)).toThrow(/clusterWeights was removed.*attestedOnsets.*bannedWordFinalCodas.*single-sound onset.*non-final coda/i);

    for (const key of ["letterLengthTargets", "letterLengthRelaxedAfter"] as const) {
      expect(() => validateConfig({
        ...englishConfig,
        phonology: { ...englishConfig.phonology, syllableStructure: { ...englishConfig.phonology.syllableStructure, [key]: {} } },
      } as unknown as LanguageConfig), key).toThrow(`syllableStructure.${key} was removed`);
    }
  });

  it("keeps clusterConstraint.banned and earlier rules' bans when a rule's except names them", () => {
    const baseBans = expandClusterConstraintBans(englishConfig.phonology);
    const custom = {
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        clusterConstraint: {
          ...englishConfig.phonology.clusterConstraint!,
          banned: [["s", "b"], ["d", "s"]] as [string, string][],
        },
      },
    };
    const customBans = expandClusterConstraintBans(custom.phonology);
    expect(customBans.length).toBe(baseBans.length + 2);
    expect(customBans).toContainEqual(["s", "b"]);
    expect(customBans).toContainEqual(["d", "s"]);

    const earlierRule = expandClusterConstraintBans({
      phonemeMaps: englishConfig.phonology.phonemeMaps,
      clusterConstraint: {
        repair: "drop-coda",
        rules: [
          { mode: "ban", coda: { sounds: ["s"] }, onset: { sounds: ["b"] } },
          { mode: "ban", coda: { sounds: ["s"] }, onset: { sounds: ["b", "p"] }, except: [["s", "b"]] },
        ],
      },
    });
    expect(earlierRule).toContainEqual(["s", "b"]);

    const bareWord = createGenerator(englishConfig).generateWord({ seed: 596, morphology: false });
    const hasSB = (w: typeof bareWord) =>
      w.syllables.some((s, i) => i + 1 < w.syllables.length && s.coda.at(-1)?.sound === "s" && w.syllables[i + 1].onset[0]?.sound === "b");
    expect(hasSB(bareWord)).toBe(true);
    const blocked = createGenerator({
      ...englishConfig,
      phonology: { ...englishConfig.phonology, clusterConstraint: { ...englishConfig.phonology.clusterConstraint!, banned: [["s", "b"]] } },
    }).generateWord({ seed: 596, morphology: false });
    expect(hasSB(blocked)).toBe(false);
  });
});
