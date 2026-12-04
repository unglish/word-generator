/**
 * Engine-owned configuration: a generator has one config. Legality tables and
 * stress rules are built from it once and shared; each shipped root engine
 * takes its other settings from its own config, translated once from that
 * language config.
 */
import { describe, expect, it, vi } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import { DEFAULT_ROOT_REPAIRS, type LanguageConfig } from "../config/language.js";
import type { Phoneme, Word } from "../types.js";
import { rootPhonologyFromLanguage } from "./engines/language-adapters.js";

const tableBuilds = vi.hoisted(() => ({ count: 0 }));

vi.mock("./phonotactic-tables.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./phonotactic-tables.js")>();
  return {
    ...actual,
    buildPhonotacticTables: (...args: Parameters<typeof actual.buildPhonotacticTables>) => {
      tableBuilds.count++;
      return actual.buildPhonotacticTables(...args);
    },
  };
});

const engineIds = ["joint-rime-onset", "legacy-weighted"] as const;

function stageNames(word: Word): string[] {
  return (word.trace?.stages ?? []).map(stage => stage.name);
}

function withEngine(id: string, overrides: Partial<LanguageConfig> = {}): LanguageConfig {
  return { ...englishConfig, rootEngine: id, ...overrides };
}

/** Overrides that swap in a new inventory, with phoneme maps rebuilt from its position weights. */
function inventory(phonemes: Phoneme[]): Pick<LanguageConfig, "phonemes" | "phonemeMaps"> {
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

/**
 * English with /h/ relabelled as a glide. The glottal place weight absorbs the
 * manner change, so every sonority level is unchanged. The manner-only
 * sonority class used at junctions does change, so the test compares against
 * the legacy engine, which reads no onset classes.
 */
function hRelabelledAsGlide(id: string): LanguageConfig {
  const { mannerOfArticulation, placeOfArticulation } = englishConfig.sonorityHierarchy;
  const shift = (mannerOfArticulation.fricative ?? 0) - (mannerOfArticulation.glide ?? 0);
  return withEngine(id, {
    ...inventory(englishConfig.phonemes.map(phone =>
      phone.sound === "h" ? { ...phone, mannerOfArticulation: "glide" as const } : phone)),
    sonorityHierarchy: {
      ...englishConfig.sonorityHierarchy,
      placeOfArticulation: { ...placeOfArticulation, glottal: (placeOfArticulation.glottal ?? 0) + shift },
    },
  });
}

describe("engine-owned configuration", () => {
  it.each(engineIds)("builds the legality tables once for a %s generator", (id) => {
    const before = tableBuilds.count;
    createGenerator(withEngine(id));
    expect(tableBuilds.count - before).toBe(1);
  });

  it.each(engineIds)("records the %s engine's id in traces", (id) => {
    expect(createGenerator(withEngine(id)).generateWord({ seed: 7, trace: true }).trace?.engine).toBe(id);
  });

  it.each(engineIds)("runs the %s engine's repairs in the order the config lists them", (id) => {
    const reordered = [...DEFAULT_ROOT_REPAIRS].reverse();
    const stages = stageNames(createGenerator(withEngine(id, { rootRepairs: reordered }))
      .generateWord({ seed: 11, trace: true }));
    const repairStages = stages.filter(stage => (reordered as readonly string[]).includes(stage));
    expect(repairStages).toEqual(reordered);
  });

  it.each(engineIds)("bridges the %s engine's vowel hiatus with the config's onsets, not the default /h/", (id) => {
    const inserted = insertedBridges(withEngine(id, {
      hiatusPolicy: { ...englishConfig.hiatusPolicy!, fallbackBridgeOnsets: [["n", 1]] },
    }));
    expect(inserted.length).toBeGreaterThan(0);
    expect(new Set(inserted)).toEqual(new Set(["n"]));
  });

  it.each(engineIds)("builds the %s engine for an inventory without the default /h/ bridge", (id) => {
    const config = withEngine(id, {
      ...inventory(englishConfig.phonemes.filter(phone => phone.sound !== "h")),
      gapSpellings: englishConfig.gapSpellings?.filter(gap => !gap.phonemes.includes("h")),
      clusterConstraint: {
        ...englishConfig.clusterConstraint!,
        rules: (englishConfig.clusterConstraint!.rules ?? []).filter(rule => !rule.onset?.sounds?.includes("h")),
      },
      codaConstraints: {
        ...englishConfig.codaConstraints,
        bannedCodas: englishConfig.codaConstraints?.bannedCodas?.filter(sound => sound !== "h"),
      },
      morphology: {
        ...englishConfig.morphology!,
        boundaryPolicy: { ...englishConfig.morphology!.boundaryPolicy, fallbackBridgeOnsets: [["n", 1]] },
      },
      hiatusPolicy: undefined,
    });
    const word = createGenerator(config).generateWord({ seed: 3, morphology: false });
    expect(word.pronunciation).not.toContain("h");
  });

  it("takes the fitted engine's onset classes from the config's inventory", () => {
    const original = rootPhonologyFromLanguage(englishConfig).tables.sonorityBySound;
    const relabelled = rootPhonologyFromLanguage(hRelabelledAsGlide("joint-rime-onset")).tables.sonorityBySound;
    expect(relabelled).toEqual(original);

    // Legacy draws no onset classes, so the relabel leaves it unchanged.
    expect(pronunciations(hRelabelledAsGlide("legacy-weighted")))
      .toEqual(pronunciations(withEngine("legacy-weighted")));
    expect(pronunciations(hRelabelledAsGlide("joint-rime-onset")))
      .not.toEqual(pronunciations(withEngine("joint-rime-onset")));
  });

  it("keeps omission semantics: no engine id selects legacy-weighted", () => {
    const config = { ...englishConfig };
    delete config.rootEngine;
    const omitted = createGenerator(config).generateWord({ seed: 5, trace: true });
    const explicit = createGenerator(withEngine("legacy-weighted")).generateWord({ seed: 5, trace: true });
    expect(omitted.trace?.engine).toBe("legacy-weighted");
    expect(omitted).toEqual(explicit);
  });
});
