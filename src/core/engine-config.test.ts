/**
 * Engine-owned configuration: each shipped root engine is built from its own
 * named config, and the English presets reproduce the English language config.
 */
import { describe, expect, it } from "vitest";
import {
  createGenerator,
  createJointRimeOnsetEngine,
  createLegacyWeightedEngine,
  createSeededRng,
  englishConfig,
  englishJointRimeOnset,
  englishLegacyWeighted,
  type GenerationMode,
  type RootEngine,
  type Word,
} from "../index.js";
import { DEFAULT_ROOT_REPAIRS } from "../config/language.js";

const engines = [
  {
    id: "joint-rime-onset",
    name: "english-joint-rime-onset",
    create: () => createJointRimeOnsetEngine(englishJointRimeOnset),
  },
  {
    id: "legacy-weighted",
    name: "english-legacy-weighted",
    create: () => createLegacyWeightedEngine(englishLegacyWeighted),
  },
] as const;

function countingRng(seed: number) {
  const inner = createSeededRng(seed);
  const rng = Object.assign(() => {
    rng.draws++;
    return inner();
  }, { draws: 0 });
  return rng;
}

function stageNames(word: Word): string[] {
  return (word.trace?.stages ?? []).map(stage => stage.name);
}

describe("engine-owned configuration", () => {
  describe.each(engines)("$id preset", ({ id, name, create }) => {
    const fromLanguage = createGenerator({ ...englishConfig, rootEngine: id });
    const fromPreset = createGenerator(englishConfig, { rootEngine: create() });

    it("names its config and keeps the engine id in traces", () => {
      const engine = create();
      expect(engine.id).toBe(id);
      expect(engine.name).toBe(name);
      expect(fromPreset.generateWord({ seed: 7, trace: true }).trace?.engine).toBe(id);
    });

    it.each([
      ["lexicon", true],
      ["lexicon", false],
      ["text", true],
      ["text", false],
    ] as const)("replays the language-config engine in %s mode, morphology %s", (mode: GenerationMode, morphology) => {
      for (const syllableCount of [undefined, 1, 3, 5]) {
        for (let seed = 0; seed < 12; seed++) {
          const expectedRand = countingRng(seed);
          const actualRand = countingRng(seed);
          const options = { mode, morphology, syllableCount, trace: true };
          const expected = fromLanguage.generateWord({ ...options, rand: expectedRand });
          const actual = fromPreset.generateWord({ ...options, rand: actualRand });
          expect(actual, `seed ${seed}, ${syllableCount ?? "sampled"} syllables`).toEqual(expected);
          expect(actualRand.draws).toBe(expectedRand.draws);
        }
      }
    });

    it("replays a continuous stream from one RNG", () => {
      const expectedRand = countingRng(592);
      const actualRand = countingRng(592);
      for (let index = 0; index < 40; index++) {
        const options = { mode: index % 2 ? "text" : "lexicon", trace: index % 4 === 0 } as const;
        expect(fromPreset.generateWord({ ...options, rand: actualRand }), `word ${index}`)
          .toEqual(fromLanguage.generateWord({ ...options, rand: expectedRand }));
      }
      expect(actualRand.draws).toBe(expectedRand.draws);
    });

    it("reads repairs from its own config, not the language config", () => {
      const reordered = [...DEFAULT_ROOT_REPAIRS].reverse();
      const languageOnly = createGenerator(
        { ...englishConfig, rootRepairs: reordered },
        { rootEngine: create() },
      ).generateWord({ seed: 11, trace: true });
      expect(languageOnly).toEqual(fromPreset.generateWord({ seed: 11, trace: true }));

      const engine = id === "joint-rime-onset"
        ? createJointRimeOnsetEngine({ ...englishJointRimeOnset, repairs: reordered })
        : createLegacyWeightedEngine({ ...englishLegacyWeighted, repairs: reordered });
      const stages = stageNames(createGenerator(englishConfig, { rootEngine: engine })
        .generateWord({ seed: 11, trace: true }));
      const repairStages = stages.filter(stage => (reordered as readonly string[]).includes(stage));
      expect(repairStages).toEqual(reordered);
    });
  });

  it("reads repetition penalties from the engine config", () => {
    const options = { mode: "lexicon", morphology: false, trace: true } as const;
    const roots = (generator: ReturnType<typeof createGenerator>, seed: number) =>
      generator.generateWord({ ...options, seed }).lexical?.root;
    const preset = createGenerator(englishConfig, { rootEngine: engines[0].create() });
    // The language config's policy guides only vowel reduction, never the engine's roots.
    const languageWithout = createGenerator(
      { ...englishConfig, rootRepetition: undefined },
      { rootEngine: engines[0].create() },
    );
    const engineWithout = createGenerator(englishConfig, {
      rootEngine: createJointRimeOnsetEngine({ ...englishJointRimeOnset, rootRepetition: undefined }),
    });
    let changed = 0;
    for (let seed = 0; seed < 200; seed++) {
      const expected = roots(preset, seed);
      expect(roots(languageWithout, seed), `seed ${seed}`).toEqual(expected);
      if (JSON.stringify(roots(engineWithout, seed)) !== JSON.stringify(expected)) changed++;
    }
    expect(changed).toBeGreaterThan(0);
  });

  it("validates hiatus bridges and boundary drops in a directly built config", () => {
    expect(() => createJointRimeOnsetEngine({ ...englishJointRimeOnset, hiatusBridges: [["zz", 1]] }))
      .toThrow("hiatusBridges contains unknown phoneme \"zz\"");
    expect(() => createLegacyWeightedEngine({
      ...englishLegacyWeighted,
      hiatusPolicy: { ...englishLegacyWeighted.hiatusPolicy!, fallbackBridgeOnsets: [["h", 0]] },
    })).toThrow("hiatusPolicy.fallbackBridgeOnsets has invalid weight 0");
    expect(() => createJointRimeOnsetEngine({
      ...englishJointRimeOnset,
      boundaryDrops: { equalSonorityDrop: 120, risingCodaDrop: 0 },
    })).toThrow("boundaryDrops.equalSonorityDrop is 120, must be in [0, 100]");
  });

  it("prefers an engine passed to createGenerator over config.rootEngine", () => {
    const legacy = createGenerator(englishConfig, { rootEngine: engines[1].create() });
    expect(englishConfig.rootEngine).toBe("joint-rime-onset");
    expect(legacy.generateWord({ seed: 3, trace: true }).trace?.engine).toBe("legacy-weighted");
  });

  it("keeps omission semantics: no engine id selects legacy-weighted", () => {
    const config = { ...englishConfig };
    delete config.rootEngine;
    const omitted = createGenerator(config).generateWord({ seed: 5, trace: true });
    const preset = createGenerator(config, { rootEngine: engines[1].create() })
      .generateWord({ seed: 5, trace: true });
    expect(omitted.trace?.engine).toBe("legacy-weighted");
    expect(omitted).toEqual(preset);
  });

  it.each([
    ["joint-rime-onset", (bridges: [string, number][]) =>
      createJointRimeOnsetEngine({ ...englishJointRimeOnset, hiatusBridges: bridges })],
    ["legacy-weighted", (bridges: [string, number][]) =>
      createLegacyWeightedEngine({
        ...englishLegacyWeighted,
        hiatusPolicy: { ...englishLegacyWeighted.hiatusPolicy!, fallbackBridgeOnsets: bridges },
      })],
  ] as const)("lets a %s config choose its own hiatus bridges", (_id, build: (bridges: [string, number][]) => RootEngine) => {
    const generator = createGenerator(englishConfig, { rootEngine: build([["h", 1]]) });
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
});
