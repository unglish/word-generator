/**
 * Generators with equal settings share the root engine, its tables and the
 * writer, which are slow to build and large. A changed setting gets its own.
 */
import { afterAll, describe, expect, it, vi } from "vitest";
import type { LanguageConfig } from "../index.js";
import { collectGarbage } from "../test-support/garbage.js";
import { createSeededRng } from "../utils/random.js";

const built: string[] = [];

// Load the library again, with spies: a generator from another test file could hold a place for shared parts.
vi.resetModules();
vi.doMock("./engines/joint-rime-onset.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./engines/joint-rime-onset.js")>();
  return {
    ...actual,
    createJointRimeOnsetEngine: (...args: Parameters<typeof actual.createJointRimeOnsetEngine>) => {
      built.push("engine");
      return actual.createJointRimeOnsetEngine(...args);
    },
  };
});
vi.doMock("./writers/fitted-pair-trigram.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./writers/fitted-pair-trigram.js")>();
  return {
    ...actual,
    createFittedPairTrigramWriter: (...args: Parameters<typeof actual.createFittedPairTrigramWriter>) => {
      built.push("writer");
      return actual.createFittedPairTrigramWriter(...args);
    },
  };
});
afterAll(() => {
  vi.doUnmock("./engines/joint-rime-onset.js");
  vi.doUnmock("./writers/fitted-pair-trigram.js");
  vi.resetModules();
});

const { createGenerator, englishConfig } = await import("../index.js");
const { copySettings } = await import("../config/copy-settings.js");
const { jointRimeOnsetConfig } = await import("./engines/builtin.js");
const { createJointRimeOnsetEngine } = await import("./engines/joint-rime-onset.js");
const { registerRootEngine } = await import("./engines/registry.js");
const { withStageDrawHook } = await import("./stage-streams.js");
const { createFittedPairTrigramWriter } = await import("./writers/fitted-pair-trigram.js");
const { registerWriter } = await import("./writers/registry.js");
const { fittedPairTrigramConfig } = await import("./writers/spelling-adapter.js");

/** What a new generator has to build because no other generator has it. */
function builtFor(config: LanguageConfig): string[] {
  built.length = 0;
  createGenerator(config);
  return [...built];
}

/** A separate copy of the English config with an edit. */
function english(edit: (config: LanguageConfig) => void = () => {}): LanguageConfig {
  const config = copySettings(englishConfig);
  edit(config);
  return config;
}

const morphology = englishConfig.morphology!;
const onlyIng: LanguageConfig = {
  ...englishConfig,
  morphology: {
    ...morphology,
    fittedSuffixes: undefined,
    suffixes: morphology.suffixes.filter(({ written }) => written === "ing"),
    templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
  },
};

const SEEDS = Array.from({ length: 60 }, (_, seed) => seed);

describe("parts shared between generators", () => {
  it("builds nothing new when only the morphology differs", () => {
    expect(builtFor(onlyIng)).toEqual([]);
    expect(builtFor({ ...englishConfig, morphology: undefined })).toEqual([]);
    expect(builtFor(english())).toEqual([]);
  });

  it.each<[string, string[], (config: LanguageConfig) => void]>([
    ["one phoneme's weight", ["engine"], ({ phonology: { phonemes } }) => { phonemes.at(-1)!.midWord += 0.001; }],
    ["one cluster", ["engine"], ({ phonology: { clusterLimits } }) => { clusterLimits!.attestedCodas!.at(-1)!.push("t"); }],
    ["one boundary drop", ["engine"], ({ root: { generationWeights } }) => { generationWeights.boundaryPolicy.risingCodaDrop += 0.001; }],
    ["one one-letter word", ["writer"], ({ spelling: { writtenFormConstraints } }) => { writtenFormConstraints!.oneLetterWords!.pop(); }],
    ["one sound", ["engine", "writer"], (config) => {
      const extra = { ...config.phonology.phonemes.at(-1)!, sound: "test" };
      config.phonology.phonemes.push(extra);
      config.phonology.phonemeMaps.nucleus.set(extra.sound, [extra]);
      config.spelling.fallbackSpellings = { ...config.spelling.fallbackSpellings, test: "e" };
    }],
  ])("builds only what depends on %s", (_, parts, edit) => {
    expect(builtFor(english(edit))).toEqual(parts);
  });

  it("gives an edited config its own parts and leaves the earlier generator alone", () => {
    const config = english();
    const earlier = createGenerator(config);
    config.spelling.writtenFormConstraints!.oneLetterWords!.length = 0;
    config.phonology.phonemes.forEach((phoneme) => { phoneme.startWord = phoneme.sound === "s" ? 1 : phoneme.startWord; });
    expect(builtFor(config)).toEqual(["engine", "writer"]);
    const fresh = createGenerator(englishConfig);
    for (const seed of SEEDS) expect(earlier.generateWord({ seed })).toEqual(fresh.generateWord({ seed }));
  });

  it("builds an engine or writer that did not ask to be shared for every generator", () => {
    registerRootEngine({ id: "private", configFromRoot: jointRimeOnsetConfig, create: createJointRimeOnsetEngine });
    registerWriter({ id: "private", configFromSpelling: fittedPairTrigramConfig, create: createFittedPairTrigramWriter });
    const config: LanguageConfig = { ...englishConfig, root: { ...englishConfig.root, engine: "private" }, spelling: { ...englishConfig.spelling, writer: "private" } };
    expect(builtFor(config)).toEqual(["engine", "writer"]);
    expect(builtFor(config)).toEqual(["engine", "writer"]);
  });

  it("finds the parts while a generator uses them, and lets them go afterwards", async () => {
    const config = english(({ phonology: { phonemes }, spelling: { writtenFormConstraints } }) => {
      phonemes.at(-1)!.midWord += 0.002;
      writtenFormConstraints!.oneLetterWords!.shift();
    });
    const useOne = async () => {
      const generator = createGenerator(config);
      await collectGarbage();
      expect(builtFor(config)).toEqual([]);
      generator.generateWord({ seed: 1 });
    };
    // Earlier tests' parts would otherwise take up the few places for shared ones.
    await collectGarbage();
    await useOne();
    await collectGarbage();
    expect(builtFor(config)).toEqual(["engine", "writer"]);
  });
});

describe("generators that share parts", () => {
  const plain = createGenerator(englishConfig);
  const ing = createGenerator(onlyIng);
  const traced = (generator: typeof plain) => SEEDS.map((seed) => generator.generateWord({ seed, trace: true }));

  it("make the same words when they take turns", () => {
    const [plainAlone, ingAlone] = [traced(plain), traced(ing)];
    for (const seed of SEEDS) {
      expect(plain.generateWord({ seed, trace: true })).toEqual(plainAlone[seed]);
      expect(ing.generateWord({ seed, trace: true })).toEqual(ingAlone[seed]);
    }
  });

  it("make the same words when one interrupts the other at any draw", () => {
    const [plainAlone, ingAlone] = [traced(plain), traced(ing)];
    let interruptions = 0;
    let inside = false;
    const interrupt = (r: number): number => {
      if (inside) return r;
      inside = true;
      const seed = interruptions++ % SEEDS.length;
      expect(ing.generateWord({ seed, trace: true })).toEqual(ingAlone[seed]);
      inside = false;
      return r;
    };
    for (const seed of SEEDS.slice(0, 20)) {
      const rand = createSeededRng(seed);
      const word = withStageDrawHook((_, r) => interrupt(r), () =>
        plain.generateWord({ rand: () => interrupt(rand()), trace: true }));
      expect(word).toEqual(plainAlone[seed]);
    }
    expect(interruptions).toBeGreaterThan(400);
  });
});
