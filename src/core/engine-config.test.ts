/**
 * Engine-owned configuration: a generator has one config. Its engine and the
 * rest of its pipeline read one set of legality tables and stress rules built
 * from it, which generators with equal settings share. The shipped root engine
 * takes its other settings from its own config, translated once from that
 * language config.
 */
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import { DEFAULT_ROOT_REPAIRS, type LanguageConfig } from "../config/language.js";
import { britishEnglishConfig } from "../config/british-english.js";
import { copySettings } from "../config/copy-settings.js";
import type { Phoneme, Word } from "../types.js";
import { configSections } from "./config-sections.js";
import type { FittedWeightedOutcome } from "./engines/fitted-data.js";
import { findExample } from "../test-support/find-example.js";
import { rootPhonologyFor } from "../test-support/root-engine-inputs.js";
import { wreck } from "../test-support/wreck.js";

function stageNames(word: Word): string[] {
  return (word.trace?.stages ?? []).map(stage => stage.name);
}

function inventory(phonemes: Phoneme[]): Pick<LanguageConfig["phonology"], "phonemes" | "phonemeMaps"> {
  const phonemeMaps = { onset: new Map<string, Phoneme[]>(), nucleus: new Map<string, Phoneme[]>(), coda: new Map<string, Phoneme[]>() };
  for (const position of ["onset", "nucleus", "coda"] as const) {
    for (const phoneme of phonemes) {
      if ((phoneme[position] ?? 0) <= 0) continue;
      const bucket = phonemeMaps[position].get(phoneme.sound) ?? [];
      phonemeMaps[position].set(phoneme.sound, [...bucket, phoneme]);
    }
  }
  return { phonemes, phonemeMaps };
}

function insertedBridges(config: LanguageConfig): string[] {
  const generator = createGenerator(config);
  const inserted: string[] = [];
  for (let seed = 0; seed < 2_000 && inserted.length < 5; seed++) {
    const word = generator.generateWord({ seed, morphology: false, trace: true });
    for (const event of word.trace?.structural ?? []) {
      if (event.event === "vowelHiatusFallback") inserted.push(event.inserted);
    }
  }
  return inserted;
}

function pronunciations(config: LanguageConfig): string[] {
  const generator = createGenerator(config);
  return Array.from({ length: 300 }, (_, seed) =>
    generator.generateWord({ seed, morphology: false }).pronunciation);
}

function hRelabelledAsGlide(): LanguageConfig {
  const { mannerOfArticulation, placeOfArticulation } = englishConfig.phonology.sonorityHierarchy;
  const shift = (mannerOfArticulation.fricative ?? 0) - (mannerOfArticulation.glide ?? 0);
  return {
    ...englishConfig,
    phonology: {
      ...englishConfig.phonology,
      ...inventory(englishConfig.phonology.phonemes.map(phone =>
        phone.sound === "h" ? { ...phone, mannerOfArticulation: "glide" as const } : phone)),
      sonorityHierarchy: {
        ...englishConfig.phonology.sonorityHierarchy,
        placeOfArticulation: { ...placeOfArticulation, glottal: (placeOfArticulation.glottal ?? 0) + shift },
      },
    },
  };
}

describe("engine-owned configuration", () => {
  it("ignores edits to a config after building a generator from it", () => {
    const config = copySettings(englishConfig);
    const generator = createGenerator(config);
    wreck(config);
    expect(config.phonology).toBeUndefined();
    const expected = createGenerator(englishConfig);
    for (let seed = 0; seed < 300; seed++) {
      expect(generator.generateWord({ seed, trace: true }), `seed ${seed}`).toEqual(expected.generateWord({ seed, trace: true }));
    }
  });

  it("makes the usual words when englishConfig is edited before generateWord loads", async () => {
    vi.resetModules();
    onTestFinished(() => { vi.resetModules(); });
    const loaded = await import("../config/english.js");
    wreck(loaded.englishConfig);
    const { generateWord } = await import("../index.js");
    const expected = createGenerator(englishConfig);
    for (let seed = 0; seed < 300; seed++) {
      expect(generateWord({ seed, trace: true }), `seed ${seed}`).toEqual(expected.generateWord({ seed, trace: true }));
    }
  });

  it.each([["American", englishConfig], ["British", britishEnglishConfig]])("uses the frozen %s tables without a copy", (_, config) => {
    const { root, spelling, phonology, morphology } = configSections(config);
    expect(root.model).toBe(config.root.fittedRoots);
    expect(spelling.tables).toBe(config.spelling.fittedSpellings);
    expect(phonology.stress.fitted).toBe(config.phonology.stress.fitted);
    expect(morphology!.fittedSuffixes).toBe(config.morphology!.fittedSuffixes);
  });

  it("ignores edits to a word after returning it", () => {
    // A ban on a coda English never has: the same words from parts no other generator has used yet.
    const generator = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        bannedWordFinalCodas: [...englishConfig.phonology.bannedWordFinalCodas!, ["h", "h"]],
      },
    });
    const untouched = createGenerator(englishConfig);
    for (let seed = 0; seed < 600; seed++) {
      const word = generator.generateWord({ seed, trace: true });
      expect(word, `seed ${seed}`).toEqual(untouched.generateWord({ seed, trace: true }));
      wreck(word);
    }
  });

  it("builds one set of legality tables for equal settings and another for changed ones", async () => {
    vi.resetModules();
    vi.doMock("./phonotactic-tables.js", async (importOriginal) => {
      const actual = await importOriginal<typeof import("./phonotactic-tables.js")>();
      return { ...actual, buildPhonotacticTables: vi.fn(actual.buildPhonotacticTables) };
    });
    onTestFinished(() => {
      vi.doUnmock("./phonotactic-tables.js");
      vi.resetModules();
    });
    const { createGenerator, englishConfig } = await import("../index.js");
    const { buildPhonotacticTables } = await import("./phonotactic-tables.js");
    const builds = (config: LanguageConfig) => {
      vi.mocked(buildPhonotacticTables).mockClear();
      createGenerator(config);
      return vi.mocked(buildPhonotacticTables).mock.calls.length;
    };
    expect(builds(copySettings(englishConfig))).toBe(0);
    expect(builds({ ...englishConfig, phonology: { ...englishConfig.phonology, bannedWordFinalCodas: [["n", "s"]] } })).toBe(1);
  });

  it("runs repairs in the order the config lists them", () => {
    const reordered = [...DEFAULT_ROOT_REPAIRS].reverse();
    const stages = stageNames(createGenerator({ ...englishConfig, root: { ...englishConfig.root, rootRepairs: reordered } })
      .generateWord({ seed: 11, trace: true }));
    const repairStages = stages.filter(stage => (reordered as readonly string[]).includes(stage));
    expect(repairStages).toEqual(reordered);
  });

  it("inserts a bridge in fitted roots only when the config supplies one", () => {
    expect(insertedBridges({
      ...englishConfig, root: { ...englishConfig.root, hiatusPolicy: undefined },
    })).toEqual([]);
    const inserted = insertedBridges({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        hiatusPolicy: { ...englishConfig.root.hiatusPolicy!, fallbackBridgeOnsets: [["n", 1]] },
      },
    });
    expect(inserted.length).toBeGreaterThan(0);
    expect(new Set(inserted)).toEqual(new Set(["n"]));
  });

  it("builds the engine for an inventory without the English /h/ bridge", () => {
    const config: LanguageConfig = {
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        ...inventory(englishConfig.phonology.phonemes.filter(phone => phone.sound !== "h")),
        clusterConstraint: {
          ...englishConfig.phonology.clusterConstraint!,
          rules: (englishConfig.phonology.clusterConstraint!.rules ?? []).filter(rule => !rule.onset?.sounds?.includes("h")),
        },
        codaConstraints: {
          ...englishConfig.phonology.codaConstraints,
          bannedCodas: englishConfig.phonology.codaConstraints?.bannedCodas?.filter(sound => sound !== "h"),
        },
        medialOnsetDrops: undefined,
      },
      morphology: {
        ...englishConfig.morphology!,
        boundaryPolicy: { ...englishConfig.morphology!.boundaryPolicy, fallbackBridgeOnsets: [["n", 1]] },
      },
      root: {
        ...englishConfig.root,
        hiatusPolicy: undefined,
      },
    };
    expect(() => createGenerator(config).generateWord({ seed: 3, morphology: false })).not.toThrow();
  });

  it("draws roots from the config's own sound tables", () => {
    const { fittedRoots } = englishConfig.root;
    const withoutS = (onsets: FittedWeightedOutcome[]) => onsets.filter(({ outcome }) => !outcome.startsWith("s"));
    const { mono, init } = fittedRoots.onsetByPos;
    const firstSounds = (config: LanguageConfig) => createGenerator(config)
      .generateWords(500, { seed: 1, morphology: false }).map(({ syllables }) => syllables[0].onset[0]?.sound);
    expect(firstSounds(englishConfig)).toContain("s");
    expect(firstSounds({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        fittedRoots: { ...fittedRoots, onsetByPos: { ...fittedRoots.onsetByPos, mono: withoutS(mono), init: withoutS(init) } },
      },
    })).not.toContain("s");
  });

  it("spells roots from the config's own spelling tables", () => {
    const { bigrams } = englishConfig.spelling.fittedSpellings;
    const pairs = bigrams.pairs.map((pair) => pair.replace(/^sh /, "sz "));
    const spellings = (config: LanguageConfig) => createGenerator(config)
      .generateWords(500, { seed: 1, morphology: false }).map(({ written }) => written.clean).join(" ");
    expect(spellings(englishConfig)).not.toContain("sz");
    expect(spellings({ ...englishConfig, spelling: { ...englishConfig.spelling, fittedSpellings: { ...englishConfig.spelling.fittedSpellings, bigrams: { ...bigrams, pairs } } } }))
      .toContain("sz");
  });

  it("takes the fitted engine's onset classes from the config's inventory", () => {
    const original = rootPhonologyFor(englishConfig).tables.sonorityBySound;
    const relabelled = rootPhonologyFor(hRelabelledAsGlide()).tables.sonorityBySound;
    expect(relabelled).toEqual(original);
    expect(pronunciations(hRelabelledAsGlide())).not.toEqual(pronunciations(englishConfig));
  });

  it("draws no syllable that starts with one of the config's glides straight after a vowel", () => {
    const hAfterVowel = (config: LanguageConfig) => {
      const generator = createGenerator({
        ...config,
        root: {
          ...config.root,
          hiatusPolicy: { ...englishConfig.root.hiatusPolicy!, postVowelGlideMultiplier: 0, fallbackBridgeOnsets: [["n", 1]] },
        },
      });
      return Array.from({ length: 1_000 }, (_, seed) => generator.generateWord({ seed, morphology: false, trace: true }))
        .map(({ trace }) => trace!.stages.find(({ name }) => name === "generateSyllables")!.after)
        .filter(drawn => drawn.some((syllable, i) => syllable.onset[0] === "h" && drawn[i - 1]?.coda.length === 0));
    };
    expect(hAfterVowel(englishConfig)).not.toEqual([]);
    expect(hAfterVowel(hRelabelledAsGlide())).toEqual([]);
  });

  it("lets a glide start a syllable straight after a vowel by default", () => {
    expect(() => findExample(({ trace }) => trace!.stages.find(({ name }) => name === "generateSyllables")!.after
      .some(({ onset }, i, drawn) => ["w", "j"].includes(onset[0]) && drawn[i - 1]?.coda.length === 0), {
      property: "a glide after an open syllable", limit: 2_000, options: { morphology: false },
    })).not.toThrow();
  });

  it("reduces vowels to the config's own phonemes", () => {
    const generator = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        ...inventory(englishConfig.phonology.phonemes.map(phone =>
          phone.sound === "ə" ? { ...phone, placeOfArticulation: "back" as const } : phone)),
      },
    });
    const reduced = Array.from({ length: 200 }, (_, seed) => generator.generateWord({ seed, morphology: false }))
      .flatMap(word => word.syllables.flatMap(syllable => syllable.nucleus))
      .filter(vowel => vowel.reduced && vowel.sound === "ə");
    expect(reduced.length).toBeGreaterThan(0);
    expect(new Set(reduced.map(vowel => vowel.placeOfArticulation))).toEqual(new Set(["back"]));
  });
});
