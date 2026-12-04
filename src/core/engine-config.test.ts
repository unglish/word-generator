/**
 * Engine-owned configuration: a generator has one config. Each shipped root
 * engine is built from its own engine config, translated once from that
 * language config, and reads nothing else.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, type Word } from "../index.js";
import { DEFAULT_ROOT_REPAIRS, type LanguageConfig } from "../config/language.js";
import { createJointRimeOnsetEngine } from "./engines/joint-rime-onset.js";
import { createLegacyWeightedEngine } from "./engines/legacy-weighted-factory.js";
import {
  jointRimeOnsetConfigFromLanguage,
  legacyWeightedConfigFromLanguage,
} from "./engines/language-adapters.js";

const engineIds = ["joint-rime-onset", "legacy-weighted"] as const;

function stageNames(word: Word): string[] {
  return (word.trace?.stages ?? []).map(stage => stage.name);
}

function withEngine(id: string, overrides: Partial<LanguageConfig> = {}): LanguageConfig {
  return { ...englishConfig, rootEngine: id, ...overrides };
}

describe("engine-owned configuration", () => {
  it.each(engineIds)("names the %s engine after the language config and keeps its id in traces", (id) => {
    const config = withEngine(id);
    const engineConfig = id === "joint-rime-onset"
      ? jointRimeOnsetConfigFromLanguage(config)
      : legacyWeightedConfigFromLanguage(config);
    expect(engineConfig.name).toBe(englishConfig.name);
    expect(createGenerator(config).generateWord({ seed: 7, trace: true }).trace?.engine).toBe(id);
  });

  it.each(engineIds)("runs the %s engine's repairs in the order the config lists them", (id) => {
    const reordered = [...DEFAULT_ROOT_REPAIRS].reverse();
    const stages = stageNames(createGenerator(withEngine(id, { rootRepairs: reordered }))
      .generateWord({ seed: 11, trace: true }));
    const repairStages = stages.filter(stage => (reordered as readonly string[]).includes(stage));
    expect(repairStages).toEqual(reordered);
  });

  it.each(engineIds)("lets the config choose the %s engine's hiatus bridges", (id) => {
    const generator = createGenerator(withEngine(id, {
      hiatusPolicy: { ...englishConfig.hiatusPolicy!, fallbackBridgeOnsets: [["h", 1]] },
    }));
    const inserted: string[] = [];
    for (let seed = 0; seed < 1_000 && inserted.length < 3; seed++) {
      const word = generator.generateWord({ seed, morphology: false, trace: true });
      for (const event of word.trace?.structural ?? []) {
        if (event.event === "vowelHiatusFallback") inserted.push(event.inserted);
      }
    }
    expect(inserted.length).toBeGreaterThan(0);
    expect(new Set(inserted)).toEqual(new Set(["h"]));
  });

  it("takes the fitted engine's onset classes from the config's own inventory", () => {
    const relabelled = englishConfig.phonemes.map(phone =>
      phone.sound === "h" ? { ...phone, mannerOfArticulation: "glide" as const } : phone);
    const engineConfig = jointRimeOnsetConfigFromLanguage({ ...englishConfig, phonemes: relabelled });
    expect(engineConfig.onsetClassInventory).toBe(relabelled);
  });

  it("validates hiatus bridges and boundary drops in a directly built engine config", () => {
    const joint = jointRimeOnsetConfigFromLanguage(englishConfig);
    const legacy = legacyWeightedConfigFromLanguage(englishConfig);
    expect(() => createJointRimeOnsetEngine({ ...joint, hiatusBridges: [["zz", 1]] }))
      .toThrow("hiatusBridges contains unknown phoneme \"zz\"");
    expect(() => createLegacyWeightedEngine({
      ...legacy,
      hiatusPolicy: { ...legacy.hiatusPolicy!, fallbackBridgeOnsets: [["h", 0]] },
    })).toThrow("hiatusPolicy.fallbackBridgeOnsets has invalid weight 0");
    expect(() => createJointRimeOnsetEngine({
      ...joint,
      boundaryDrops: { equalSonorityDrop: 120, risingCodaDrop: 0 },
    })).toThrow("boundaryDrops.equalSonorityDrop is 120, must be in [0, 100]");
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
