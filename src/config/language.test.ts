import { describe, it, expect } from "vitest";
import { createGenerator } from "../index.js";
import "../core/engines/sound-first.js";
import { englishConfig, legacyEnglishConfig } from "./english.js";
import { loadFittedStressTable } from "../core/fitted-stress-data.js";
import {
  Affix,
  LanguageConfig,
  computeSonorityLevels,
  expandClusterConstraintBans,
  isWholeWordAnchoredSpellingRule,
  resolveAspirationRules,
  validateConfig,
} from "./language.js";
import { VOICED_BONUS, TENSE_BONUS } from "./weights.js";
import { sonorityLevels } from "../elements/phonemes.js";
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

describe("LanguageConfig", () => {
  it("should construct a valid English config", () => {
    const config: LanguageConfig = englishConfig;
    expect(config.id).toBe("en");
    expect(config.name).toBe("English");
  });

  describe("phoneme inventory", () => {
    it("should have a non-empty phoneme list", () => {
      expect(englishConfig.phonemes.length).toBeGreaterThan(0);
    });

    it("should have phoneme maps for all syllable positions", () => {
      expect(englishConfig.phonemeMaps.onset.size).toBeGreaterThan(0);
      expect(englishConfig.phonemeMaps.nucleus.size).toBeGreaterThan(0);
      expect(englishConfig.phonemeMaps.coda.size).toBeGreaterThan(0);
    });
  });

  describe("grapheme inventory", () => {
    it("should have a non-empty grapheme list", () => {
      expect(englishConfig.graphemes.length).toBeGreaterThan(0);
    });

    it("should have grapheme maps for all syllable positions", () => {
      expect(englishConfig.graphemeMaps.onset.size).toBeGreaterThan(0);
      expect(englishConfig.graphemeMaps.nucleus.size).toBeGreaterThan(0);
      expect(englishConfig.graphemeMaps.coda.size).toBeGreaterThan(0);
    });
  });

  describe("phonotactic constraints", () => {
    it("should have invalidClusters arrays (may be empty when using feature-based constraints)", () => {
      expect(Array.isArray(englishConfig.invalidClusters.onset)).toBe(true);
      expect(Array.isArray(englishConfig.invalidClusters.coda)).toBe(true);
      expect(Array.isArray(englishConfig.invalidClusters.boundary)).toBe(true);
    });

    it("should store patterns as strings (JSON-serializable)", () => {
      for (const pattern of englishConfig.invalidClusters.onset) {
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
      const actual = expandClusterConstraintBans(englishConfig).map(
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
      const onsetMap = new Map(englishConfig.phonemeMaps.onset);
      onsetMap.set(newPalatalStop.sound, [newPalatalStop]);
      onsetMap.set(newVelarStop.sound, [newVelarStop]);

      const configWithExtraOnsets: LanguageConfig = {
        ...englishConfig,
        phonemes: [...englishConfig.phonemes, newPalatalStop, newVelarStop],
        phonemeMaps: {
          ...englishConfig.phonemeMaps,
          onset: onsetMap,
        },
      };

      const expanded = new Set(
        expandClusterConstraintBans(configWithExtraOnsets).map(
          ([coda, onset]) => `${coda}|${onset}`,
        ),
      );
      expect(expanded.has("ŋ|c")).toBe(true);
      expect(expanded.has("ŋ|q")).toBe(false);
    });
  });

  describe("sonority", () => {
    it("should reference shared weight constants for bonuses", () => {
      expect(englishConfig.sonorityHierarchy.voicedBonus).toBe(VOICED_BONUS);
      expect(englishConfig.sonorityHierarchy.tenseBonus).toBe(TENSE_BONUS);
    });

    it("should compute a level for every phoneme", () => {
      const levels = computeSonorityLevels(englishConfig);
      expect(levels.size).toBe(englishConfig.phonemes.length);
    });

    it("retains independently specified English sonority values", () => {
      for (const [sound, expected] of [
        ["p", 0.5],
        ["b", 1],
        ["i:", 10],
      ] as const) {
        const phoneme = englishConfig.phonemes.find((p) => p.sound === sound)!;
        expect(sonorityLevels.get(phoneme)).toBe(expected);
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
        computeSonorityLevels({
          ...englishConfig,
          phonemes: [phoneme],
          sonorityHierarchy: hierarchy,
        }).get(phoneme),
      ).toBe(17);
      expect(
        computeSonorityLevels({
          ...englishConfig,
          phonemes: [phoneme],
          sonorityHierarchy: {
            ...hierarchy,
            mannerOfArticulation: {},
            placeOfArticulation: {},
          },
        }).get(phoneme),
      ).toBe(7);
    });
  });

  describe("syllable structure", () => {
    it("should have English-appropriate structural limits", () => {
      expect(englishConfig.syllableStructure.maxOnsetLength).toBe(3);
      expect(englishConfig.syllableStructure.maxCodaLength).toBe(4);
      expect(englishConfig.syllableStructure.maxNucleusLength).toBe(1);
    });
  });

  describe("generation weights", () => {
    it("should have onset length distributions", () => {
      const { onsetLength } = englishConfig.generationWeights;
      expect(onsetLength.monosyllabic.length).toBeGreaterThan(0);
      expect(onsetLength.followingNucleus.length).toBeGreaterThan(0);
      expect(onsetLength.default.length).toBeGreaterThan(0);
    });

    it("should have coda length distributions", () => {
      const { codaLength } = englishConfig.generationWeights;
      expect(Object.keys(codaLength.monosyllabic).length).toBeGreaterThan(0);
      expect(codaLength.monosyllabicDefault.length).toBeGreaterThan(0);
      expect(codaLength.polysyllabicNonzero.length).toBeGreaterThan(0);
      expect(codaLength.zeroWeightEndOfWord).toBeGreaterThan(0);
      expect(codaLength.zeroWeightMidWord).toBeGreaterThan(0);
    });

    it("should have probability values between 0 and 100", () => {
      const { probability } = englishConfig.generationWeights;
      for (const [key, value] of Object.entries(probability)) {
        expect(value, key).toBeGreaterThanOrEqual(0);
        expect(value, key).toBeLessThanOrEqual(100);
      }
    });

    it("should have boundary policy values between 0 and 100", () => {
      const { boundaryPolicy } = englishConfig.generationWeights;
      for (const [key, value] of Object.entries(boundaryPolicy)) {
        expect(value, key).toBeGreaterThanOrEqual(0);
        expect(value, key).toBeLessThanOrEqual(100);
      }
    });
  });

  describe("top-down phoneme targeting", () => {
    it("defines a nonempty phoneme length distribution", () => {
      expect(englishConfig.phonemeLengthWeights.length).toBeGreaterThan(0);
    });

    it("defines syllable weights for every fitted root phoneme length", () => {
      for (const [count] of englishConfig.phonemeLengthWeights) {
        expect(englishConfig.phonemeToSyllableWeights[count].length).toBeGreaterThan(0);
      }
    });

    it.each(["phonemeLengthWeights", "phonemeToSyllableWeights"] as const)(
      "generates with %s that rejects reads of unknown keys",
      (key) => {
        const config: LanguageConfig = {
          ...englishConfig,
          phonemeLengthWeights: [[7, 1]],
          phonemeToSyllableWeights: { 7: [[2, 1]] },
        };
        const generator = createGenerator({ ...config, [key]: rejectUnknownReads(config[key]) });
        const word = generator.generateWord({ seed: 42, morphology: false, trace: true });

        expect(word.trace?.targetPhonemeCount).toBe(7);
        expect(word.syllables).toHaveLength(2);
      },
    );
  });

  describe("stress", () => {
    it("should draw stress from the fitted table and name no stress rules", () => {
      const stress = englishConfig.pronunciation.stress;
      expect(Object.keys(stress).sort()).toEqual(["fitted", "nucleus"]);
      expect(stress.fitted).toBe(loadFittedStressTable());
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
  it("should pass for the English config", () => {
    expect(() => validateConfig(englishConfig)).not.toThrow();
  });

  it.each(["legacy-weighted", "joint-rime-onset", "sound-first"])(
    "generates with omitted root settings on %s when the config rejects unknown reads",
    (rootEngine) => {
      const onsetLength = { ...englishConfig.generationWeights.onsetLength };
      const codaLength = { ...englishConfig.generationWeights.codaLength };
      delete onsetLength.rootInitial;
      delete codaLength.rootFinal;
      const generationWeights = { ...englishConfig.generationWeights, onsetLength, codaLength };
      const config = { ...englishConfig, rootEngine, generationWeights };
      delete config.rootRepetition;
      delete config.unstressedRootNuclei;

      const strictConfig = rejectUnknownReads({
        ...config,
        generationWeights: {
          ...generationWeights,
          onsetLength: rejectUnknownReads(onsetLength),
          codaLength: rejectUnknownReads(codaLength),
        },
      });
      const options = { seed: 42, morphology: true, trace: true };
      expect(createGenerator(strictConfig).generateWord(options)).toEqual(createGenerator(config).generateWord(options));
    },
  );

  it.each([[null], [false], [0], ["x"], [[]]])("rejects %j for an optional root setting before generating", (value) => {
    const { onsetLength, codaLength } = englishConfig.generationWeights;
    const malformed = [
      { ...englishConfig, generationWeights: { ...englishConfig.generationWeights, onsetLength: { ...onsetLength, rootInitial: value } } },
      { ...englishConfig, generationWeights: { ...englishConfig.generationWeights, codaLength: { ...codaLength, rootFinal: value } } },
      { ...englishConfig, rootRepetition: value },
      { ...englishConfig, unstressedRootNuclei: value },
    ] as unknown as LanguageConfig[];
    for (const config of malformed) {
      expect(() => createGenerator(config)).toThrow(/must be an object or omitted/);
    }
  });

  it.each(["legacy-weighted", "joint-rime-onset", "sound-first"])(
    "uses root settings a config supplies through a get trap on %s",
    (rootEngine) => {
      const config = { ...englishConfig, rootEngine };
      const { onsetLength, codaLength } = config.generationWeights;
      const hideRootSettings = <T extends object>(settings: T, hidden: string[]): T => {
        const target = { ...settings } as Record<string, unknown>;
        for (const key of hidden) delete target[key];
        return new Proxy(target, {
          get: (t, key) => (hidden.includes(String(key)) ? Reflect.get(settings, key) : Reflect.get(t, key)),
        }) as T;
      };
      const proxied = hideRootSettings({
        ...config,
        generationWeights: {
          ...config.generationWeights,
          onsetLength: hideRootSettings(onsetLength, ["rootInitial"]),
          codaLength: hideRootSettings(codaLength, ["rootFinal"]),
        },
      }, ["rootRepetition", "unstressedRootNuclei"]);
      expect("rootRepetition" in proxied).toBe(false);
      for (const seed of [4, 42]) {
        const options = { seed, morphology: true, trace: true };
        expect(createGenerator(proxied).generateWord(options)).toEqual(createGenerator(config).generateWord(options));
      }
    },
  );

  describe("migration from generation modes", () => {
    const morphology = englishConfig.morphology!;
    const templateWeights = morphology.templateWeights;
    const generationWeights = englishConfig.generationWeights;

    it("rejects stale lexicon template weights beside flat weights", () => {
      const config = {
        ...englishConfig,
        morphology: {
          ...morphology,
          templateWeights: { ...templateWeights, lexicon: templateWeights },
        },
      };
      expect(() => createGenerator(config)).toThrow(
        "morphology.templateWeights.lexicon was removed. Move its value to morphology.templateWeights.",
      );
    });

    it("points JavaScript callers to the flat template weights", () => {
      const config = {
        ...englishConfig,
        morphology: { ...morphology, templateWeights: { lexicon: templateWeights } },
      };
      expect(() => Reflect.apply(createGenerator, undefined, [config])).toThrow(
        "morphology.templateWeights.lexicon was removed. Move its value to morphology.templateWeights.",
      );
    });

    it("rejects legacy prefix overrides until they are moved to frequency", () => {
      const prefixes = morphology.prefixes.map((prefix) => ({
        ...prefix,
        frequencyByMode: { lexicon: prefix.written === "un" ? 100 : 0 },
      }));
      const config = {
        ...englishConfig,
        morphology: {
          ...morphology,
          prefixes,
          templateWeights: { bare: 0, prefixed: 100, suffixed: 0, both: 0 },
        },
      };
      expect(() => createGenerator(config)).toThrow(
        "morphology.prefixes[0].frequencyByMode was removed. Set frequency to frequencyByMode?.lexicon ?? frequency, then remove frequencyByMode.",
      );
      const migrated = {
        ...config,
        morphology: {
          ...config.morphology,
          prefixes: prefixes.map(({ frequencyByMode, ...prefix }) => ({
            ...prefix,
            frequency: frequencyByMode.lexicon ?? prefix.frequency,
          })),
        },
      };
      const word = createGenerator(migrated).generateWord({ seed: 0, morphology: true, trace: true });
      expect(word.trace!.morphology).toMatchObject({ template: "prefixed", prefix: "un" });
    });

    it("rejects a legacy suffix override even when morphology is disabled", () => {
      const config = {
        ...englishConfig,
        morphology: {
          ...morphology,
          enabled: false,
          suffixes: morphology.suffixes.map((suffix) => ({
            ...suffix,
            frequencyByMode: { lexicon: 50 },
          })),
        },
      };
      expect(() => validateConfig(config)).toThrow("morphology.suffixes[0].frequencyByMode was removed");
    });

    it("rejects the old initial onset profile key beside the flat profile", () => {
      const config = {
        ...englishConfig,
        generationWeights: {
          ...generationWeights,
          onsetLength: {
            ...generationWeights.onsetLength,
            rootInitialByMode: { lexicon: generationWeights.onsetLength.rootInitial },
          },
        },
      };
      expect(() => validateConfig(config)).toThrow(
        "generationWeights.onsetLength.rootInitialByMode was removed. Move rootInitialByMode.lexicon to rootInitial",
      );
    });

    it("rejects the old final coda profile key beside the flat profile", () => {
      const config = {
        ...englishConfig,
        generationWeights: {
          ...generationWeights,
          codaLength: {
            ...generationWeights.codaLength,
            rootFinalByMode: { lexicon: generationWeights.codaLength.rootFinal },
          },
        },
      };
      expect(() => validateConfig(config)).toThrow(
        "generationWeights.codaLength.rootFinalByMode was removed. Move rootFinalByMode.lexicon to rootFinal",
      );
    });

    it.each(["rootRepetition", "unstressedRootNuclei"] as const)(
      "points callers to the unscoped %s policy and accepts omitting it",
      (key) => {
        const policy = englishConfig[key]!;
        const lexical = { ...englishConfig, [key]: { ...policy, mode: "lexicon" } };
        expect(() => validateConfig(lexical)).toThrow(
          `${key}.mode was removed. Remove the mode field from ${key}.`,
        );
        expect(() => validateConfig({ ...englishConfig, [key]: undefined })).not.toThrow();
      },
    );
  });

  it("should reject whole-word anchored spelling rules", () => {
    const bad = {
      ...englishConfig,
      spellingRules: [
        ...(englishConfig.spellingRules ?? []),
        {
          name: "lexical-patch",
          pattern: "^foo$",
          replacement: "bar",
          scope: "word" as const,
        },
      ],
    };
    expect(
      isWholeWordAnchoredSpellingRule(
        bad.spellingRules[bad.spellingRules.length - 1],
      ),
    ).toBe(true);
    expect(() => validateConfig(bad)).toThrow(
      "must not use whole-word anchored patterns",
    );
  });

  it("should reject whole-word anchored spelling rules that delete the word", () => {
    const bad = {
      ...englishConfig,
      spellingRules: [
        ...(englishConfig.spellingRules ?? []),
        {
          name: "drop-word",
          pattern: "^foo$",
          replacement: "",
          scope: "word" as const,
        },
      ],
    };
    expect(
      isWholeWordAnchoredSpellingRule(
        bad.spellingRules[bad.spellingRules.length - 1],
      ),
    ).toBe(true);
    expect(() => validateConfig(bad)).toThrow(
      "must not use whole-word anchored patterns",
    );
  });

  it("should allow productive anchored spelling rules with captures", () => {
    const ok = {
      ...englishConfig,
      spellingRules: [
        ...(englishConfig.spellingRules ?? []),
        {
          name: "plural-y-to-ies",
          pattern: "^(.+)y$",
          replacement: "$1ies",
          scope: "word" as const,
        },
      ],
    };
    expect(
      isWholeWordAnchoredSpellingRule(
        ok.spellingRules[ok.spellingRules.length - 1],
      ),
    ).toBe(false);
    expect(() => validateConfig(ok)).not.toThrow();
  });

  it("should allow anchored spelling rules that use regex syntax", () => {
    const ok = {
      ...englishConfig,
      spellingRules: [
        ...(englishConfig.spellingRules ?? []),
        {
          name: "optional-u",
          pattern: "^colou?r$",
          replacement: "color",
          scope: "word" as const,
        },
      ],
    };
    expect(
      isWholeWordAnchoredSpellingRule(
        ok.spellingRules[ok.spellingRules.length - 1],
      ),
    ).toBe(false);
    expect(() => validateConfig(ok)).not.toThrow();
  });

  it("should allow weighted gap-spelling variants on the same phoneme sequence", () => {
    const ok = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "toe",
          phonemes: ["t", "u"],
          replacement: "toe",
          weight: 5,
          targetLayer: "grapheme" as const,
        },
      ],
    };
    expect(() => validateConfig(ok)).not.toThrow();
  });

  it("should reject duplicate gap-spelling variants", () => {
    const bad = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "duplicate-to",
          phonemes: ["t", "u"],
          replacement: "to",
          targetLayer: "grapheme" as const,
        },
      ],
    };
    expect(() => validateConfig(bad)).toThrow(
      "gapSpellings has duplicate variant for \"duplicate-to\"",
    );
  });

  it("should reject duplicate gap-spelling variants even when target layers differ", () => {
    const bad = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "duplicate-to-layer",
          phonemes: ["t", "u"],
          replacement: "to",
          targetLayer: "spellingRule" as const,
        },
      ],
    };
    expect(() => validateConfig(bad)).toThrow(
      "gapSpellings has duplicate variant for \"duplicate-to-layer\"",
    );
  });

  it("should reject duplicate gap-spelling variants even when hyphenation differs", () => {
    const bad = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "duplicate-any-hyphenation",
          phonemes: ["ɛ", "n", "i:"],
          replacement: "any",
          hyphenated: "an&shy;y",
          targetLayer: "grapheme" as const,
        },
      ],
    };
    expect(() => validateConfig(bad)).toThrow(
      "gapSpellings has duplicate variant for \"duplicate-any-hyphenation\"",
    );
  });

  it("should reject invalid gap-spelling weights", () => {
    const bad = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "bad-weight",
          phonemes: ["t", "u"],
          replacement: "tow",
          weight: 0,
          targetLayer: "grapheme" as const,
        },
      ],
    };
    expect(() => validateConfig(bad)).toThrow(
      "gapSpellings[16].weight must be a finite number > 0",
    );
  });

  it("should reject gap spellings without a target layer", () => {
    const bad = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "layerless",
          phonemes: ["t", "u"],
          replacement: "teau",
        } as unknown as NonNullable<typeof legacyEnglishConfig.gapSpellings>[number],
      ],
    };
    expect(() => validateConfig(bad)).toThrow(
      "gapSpellings[16].targetLayer must be one of grapheme|spellingRule|phonotactics|morphology|unknown",
    );
  });

  describe("hardLetters validation", () => {
    const withHardC = (patch: Record<string, unknown>): LanguageConfig => {
      const rules = legacyEnglishConfig.writtenFormConstraints!.hardLetters!;
      return {
        ...legacyEnglishConfig,
        writtenFormConstraints: {
          ...legacyEnglishConfig.writtenFormConstraints,
          hardLetters: [{ ...rules[0], ...patch }],
        },
      };
    };

    it("accepts the English rule", () => {
      expect(() => validateConfig(legacyEnglishConfig)).not.toThrow();
    });

    it("rejects an unknown phoneme", () => {
      expect(() => validateConfig(withHardC({ phoneme: "not-a-phoneme" }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).phoneme contains unknown phoneme \"not-a-phoneme\"",
      );
    });

    it("rejects an unknown short vowel", () => {
      expect(() => validateConfig(withHardC({ shortVowels: ["ɪ", "not-a-vowel"] }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).shortVowels contains unknown phoneme \"not-a-vowel\"",
      );
    });

    it("rejects a multi-letter softBefore entry", () => {
      expect(() => validateConfig(withHardC({ softBefore: ["e", "ie"] }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).softBefore must list single letters",
      );
    });

    it.each([
      [{ letter: "ck" }, ".letter must list single letters"],
      [{ rootFinal: { tails: ["s"], keepAfter: ["ia"], keepBefore: [] } }, ".rootFinal.keepAfter must list single letters"],
      [{ rootFinal: { tails: ["s"], keepAfter: [], keepBefore: ["tion"] } }, ".rootFinal.keepBefore must list single letters"],
      [{ otherwise: "" }, " replacements must not be empty"],
    ])("rejects %o", (patch, message) => {
      expect(() => validateConfig(withHardC(patch))).toThrow(`writtenFormConstraints.hardLetters[0] (hard-c)${message}`);
    });

    it("rejects a doubled replacement that does not start with the letter", () => {
      expect(() => validateConfig(withHardC({ afterShortVowel: "kk" }))).toThrow(
        "writtenFormConstraints.hardLetters[0] (hard-c).afterShortVowel must start with \"c\"",
      );
    });
  });

  describe("letterContexts validation", () => {
    const withLetterContext = (patch: Record<string, unknown>): LanguageConfig => ({
      ...englishConfig,
      writtenFormConstraints: {
        ...englishConfig.writtenFormConstraints,
        letterContexts: [
          { name: "hard-ch", phoneme: "k", forms: ["ch"], hardBefore: [], atRootEnd: true, replacement: "k", ...patch },
        ],
      },
    });

    it("accepts a rule that flags only atRootEnd with empty hardBefore", () => {
      expect(() => validateConfig(withLetterContext({}))).not.toThrow();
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

    it("rejects multi-letter entries in hardBefore", () => {
      expect(() => validateConfig(withLetterContext({ hardBefore: ["ei"] }))).toThrow(
        "writtenFormConstraints.letterContexts[0] (hard-ch).hardBefore must list single letters",
      );
    });
  });

  it("should reject gap spellings with unknown phonemes", () => {
    const bad = {
      ...legacyEnglishConfig,
      gapSpellings: [
        ...(legacyEnglishConfig.gapSpellings ?? []),
        {
          name: "bad-phoneme",
          phonemes: ["not-a-phoneme"],
          replacement: "x",
          targetLayer: "unknown" as const,
        },
      ],
    };
    expect(() => validateConfig(bad)).toThrow(
      "gapSpellings[16].phonemes[0] contains unknown phoneme \"not-a-phoneme\"",
    );
  });

  it("should keep legacy's gap-spelling count on a ratchet, with none for English's fitted writer", () => {
    expect(legacyEnglishConfig.gapSpellings).toHaveLength(16);
    expect(englishConfig.gapSpellings).toEqual([]);
  });

  it.each([0, -1, Infinity, NaN])("rejects a medial coda multiplier of %s", (medialCodaMultiplier) => {
    const config = withPhonemeWeights(englishConfig, (phoneme) =>
      phoneme.sound === "z" ? { ...phoneme, medialCodaMultiplier } : phoneme,
    );
    expect(() => validateConfig(config)).toThrow(
      "medialCodaMultiplier must be a finite number > 0",
    );
  });

  it.each([0, -1, Infinity, NaN])("rejects a root boundary multiplier of %s", (multiplier) => {
    expect(() => validateConfig({
      ...englishConfig,
      clusterWeights: { ...englishConfig.clusterWeights, boundary: { n: { k: multiplier } } },
    })).toThrow("clusterWeights.boundary.n.k must be a finite number > 0");
  });

  it("should throw when a phonemeMap references a phoneme not in phonemes[]", () => {
    const bad = {
      ...englishConfig,
      phonemes: [], // empty — nothing will match
    };
    expect(() => validateConfig(bad)).toThrow("not found in phonemes[]");
  });

  it("should throw when a graphemeMap references a grapheme not in graphemes[]", () => {
    const bad = {
      ...englishConfig,
      graphemes: [], // empty — nothing will match
    };
    expect(() => validateConfig(bad)).toThrow("not found in graphemes[]");
  });

  it("should throw when a probability value is out of range", () => {
    const bad = {
      ...englishConfig,
      generationWeights: {
        ...englishConfig.generationWeights,
        probability: {
          ...englishConfig.generationWeights.probability,
          finalS: 150,
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow("must be in [0, 100]");
  });

  it("should throw when aspiration rule probability is out of range", () => {
    const bad = {
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        aspiration: {
          ...englishConfig.pronunciation.aspiration!,
          rules: [
            {
              ...englishConfig.pronunciation.aspiration!.rules[0],
              probability: 101,
            },
          ],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "pronunciation.aspiration.rules[0].probability is 101, must be in [0, 100]",
    );
  });

  it("should throw when aspiration target selector sounds is empty", () => {
    const bad: LanguageConfig = {
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        aspiration: {
          ...englishConfig.pronunciation.aspiration!,
          targets: [{ segment: "onset", sounds: [] }],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "pronunciation.aspiration.targets[0].sounds must not be empty",
    );
  });

  it("should throw when aspiration target selector uses an unknown onset", () => {
    const bad: LanguageConfig = {
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        aspiration: {
          ...englishConfig.pronunciation.aspiration!,
          targets: [{ segment: "onset", sounds: ["not-a-phoneme"] }],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "pronunciation.aspiration.targets[0].sounds contains unknown onset phoneme \"not-a-phoneme\"",
    );
  });

  it("should throw when aspiration target selector uses an unknown nucleus", () => {
    const bad: LanguageConfig = {
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        aspiration: {
          ...englishConfig.pronunciation.aspiration!,
          targets: [{ segment: "nucleus", sounds: ["not-a-phoneme"] }],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "pronunciation.aspiration.targets[0].sounds contains unknown nucleus phoneme \"not-a-phoneme\"",
    );
  });

  it("should throw when aspiration previousCodaSounds uses an unknown coda", () => {
    const bad = {
      ...englishConfig,
      pronunciation: {
        ...englishConfig.pronunciation,
        aspiration: {
          ...englishConfig.pronunciation.aspiration!,
          rules: [
            {
              ...englishConfig.pronunciation.aspiration!.rules[0],
              when: { previousCodaSounds: ["not-a-phoneme"] },
            },
          ],
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "pronunciation.aspiration.rules[0].when.previousCodaSounds contains unknown coda phoneme \"not-a-phoneme\"",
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
      generationWeights: {
        ...englishConfig.generationWeights,
        boundaryPolicy: {
          ...englishConfig.generationWeights.boundaryPolicy,
          risingCodaDrop: 101,
        },
      },
    };
    expect(() => validateConfig(bad)).toThrow(
      "generationWeights.boundaryPolicy.risingCodaDrop is 101, must be in [0, 100]",
    );
  });

  it("should throw when hiatusPolicy bridge uses unknown phoneme", () => {
    const bad = {
      ...englishConfig,
      hiatusPolicy: {
        ...englishConfig.hiatusPolicy!,
        fallbackBridgeOnsets: [["not-a-phoneme", 100] as [string, number]],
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
      "morphology.boundaryPolicy.fallbackBridgeOnsets has invalid weight 0 for \"h\" (must be > 0)",
    );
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
      /morphology\.suffixes\[\d+\]\.morphophonemicRules\[0\]\.phonologicalCondition\.position must be "preceding" for suffix rules/,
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
      "morphology.templateWeights.suffixed requires at least one morphology.suffixes entry",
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
      "morphology.templateWeights.prefixed requires at least one morphology.prefixes entry",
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
      "morphology.templateWeights must have positive total weight",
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
      phonemeLengthWeights: [],
    };
    expect(() => validateConfig(bad)).toThrow(
      "phonemeLengthWeights is required",
    );
  });

  it("should throw when phonemeToSyllableWeights entry is missing for a configured phoneme length", () => {
    const bad = {
      ...englishConfig,
      phonemeToSyllableWeights: { ...englishConfig.phonemeToSyllableWeights },
    };
    delete bad.phonemeToSyllableWeights[6];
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
    [{ sources: [""] }, /\.sources must contain non-empty strings/],
    [{ stress: [] }, /\.stress must be a non-empty array/],
    [{ stress: ["bad"] }, /\.stress has invalid level "bad"/],
    [{ replacements: [] }, /\.replacements must be a non-empty array/],
    [{ replacements: [["", 1]] }, /\.replacements contains an empty sound/],
    [{ replacements: [["i:", -1]] }, /\.replacements has invalid weight -1/],
    [{ replacements: [["i:", 0]] }, /\.replacements must have positive total weight/],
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
      `morphology.suffixes[${ary}].syllables[0].stress has invalid value "primary" (must be "secondary" or omitted)`,
    );
  });

  it("rejects an allomorph syllable stress other than secondary", () => {
    const bad = withAryVariant({
      boundarySyllable: { stress: ["primary"] },
      syllables: [{ onset: [], nucleus: ["ɚ"], coda: [], stress: "tertiary" }],
    });
    expect(() => validateConfig(bad)).toThrow(
      `morphology.suffixes[${ary}].allomorphs[0].syllables[0].stress has invalid value "tertiary"`,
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
      `morphology.suffixes[${ary}].allomorphs[0].phonologicalCondition.position must be "preceding" for suffix allomorphs`,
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
      `morphology.prefixes[${index}].allomorphs[0].phonologicalCondition.position must be "following" for prefix allomorphs`,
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
      [{ nucleus: "ɚ" }, "[0].nucleus must be an object when provided"],
      [{ nucleus: ["ɚ"] }, "[0].nucleus must be an object when provided"],
      [{ nucleus: null }, "[0].nucleus must be an object when provided"],
      [{ nucleus: "" }, "[0].nucleus must be an object when provided"],
      [{ nucleus: { voiced: "yes" } }, "[0].nucleus.voiced must be boolean"],
      [{ coda: "t" }, "[0].coda must be an object when provided"],
      [{ coda: ["t"] }, "[0].coda must be an object when provided"],
      [{ coda: null }, "[0].coda must be an object when provided"],
      [{ coda: "" }, "[0].coda must be an object when provided"],
      [{ coda: { voiced: 1 } }, "[0].coda.voiced must be boolean"],
      [{ nucleus: { sounds: [] } }, "[0].nucleus.sounds must be a non-empty array"],
      [{ nucleus: { sounds: ["q!"] } }, "[0].nucleus.sounds contains unknown phoneme \"q!\""],
      [{ coda: { manner: [] } }, "[0].coda.manner must be a non-empty array"],
    ])("rejects malformed condition %o", (condition, message) => {
      expect(() => validateConfig(withHost([condition]))).toThrow(`${label}${message}`);
    });
  });
});
