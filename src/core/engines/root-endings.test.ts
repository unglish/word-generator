import { describe, expect, it } from "vitest";
import { createSeededRng, englishConfig, generateWord, type LanguageConfig } from "../../index.js";
import type { FittedEngineTables } from "./fitted-data.js";
import { createJointRimeOnsetEngine } from "./joint-rime-onset.js";
import { jointRimeOnsetConfigFor, rootPhonologyFor } from "../../test-support/root-engine-inputs.js";

const tables = englishConfig.root.fittedRoots;
const without: FittedEngineTables = { ...tables, rootEndings: undefined };
const SEEDS = 200;

/** Every context the fit knows, holding one ending so heavily that the unseen share vanishes. */
const planted = (ending: string): FittedEngineTables => ({
  ...tables,
  rootEndings: Object.fromEntries(Object.keys(tables.rootEndings!).map(key => [key, { [ending]: 1e7 }])),
});

function build(model: FittedEngineTables, syllables: number, language: LanguageConfig = englishConfig) {
  const engine = createJointRimeOnsetEngine(
    { ...jointRimeOnsetConfigFor(language), model }, rootPhonologyFor(language));
  const plans = Array.from({ length: syllables }, (_, i) => ({ onsetLength: 1, codaLength: i === syllables - 1 ? 1 : 0 }));
  return Array.from({ length: SEEDS }, (_, seed) => {
    const rand = createSeededRng(seed);
    const root = engine.buildRoot(plans, {
      targets: { phonemes: 2 * syllables + 1, syllables, edges: { initialOnsetLength: undefined, finalCodaLength: undefined } },
      streams: () => rand,
      wordStream: () => rand,
    });
    return root.map(({ onset, nucleus, coda }) =>
      [onset, nucleus, coda].map(phones => phones.map(phone => phone.sound).join(" ")).join("/"));
  });
}

const endingShare = (roots: readonly string[][], last: string) =>
  roots.filter(root => root.at(-1) === last).length / roots.length;

describe("whole endings of long roots", () => {
  it("ships endings whose clusters have the lengths in their key", () => {
    const entries = Object.entries(tables.rootEndings!);
    expect(entries.length).toBeGreaterThan(0);
    const size = (cluster: string) => (cluster ? cluster.split(" ").length : 0);
    for (const [key, endings] of entries) {
      for (const ending of Object.keys(endings)) {
        const [, coda, onset, , lastCoda] = ending.split("/");
        expect([size(coda), size(onset), size(lastCoda)].join("|")).toBe(key.split("|").slice(2).join("|"));
      }
    }
  });

  it.each([3, 4, 5])("gives a %i-syllable root the planted ending", syllables => {
    const last = "ʃ/ə/n";
    expect(endingShare(build(without, syllables), last)).toBeLessThan(0.2);
    expect(endingShare(build(planted(`eɪ//${last}`), syllables), last)).toBeGreaterThan(0.6);
  });

  it.each([1, 2])("leaves %i-syllable roots alone", syllables => {
    expect(build(planted("eɪ//ʃ/ə/n"), syllables)).toEqual(build(without, syllables));
  });

  it("draws sound by sound when the inventory lacks a sound of the ending", () => {
    const roots = build(planted("eɪ//ʘ/ə/n"), 3);
    expect(roots.every(root => root.length === 3 && root.every(syllable => syllable.split("/")[1]))).toBe(true);
    expect(roots.flat().join(" ")).not.toContain("ʘ");
  });

  it("never uses an ending the repetition policy penalises", () => {
    // /n/ opens and closes the last syllable, which the matching-coda rule makes less likely.
    const language = {
      ...englishConfig,
      root: {
        ...englishConfig.root,
        rootRepetition: { ...englishConfig.root.rootRepetition, matchingCodaMultiplier: 0, matchingCodaOverrides: undefined },
      },
    } as LanguageConfig;
    expect(endingShare(build(planted("eɪ//n/ɪ/n"), 3, language), "n/ɪ/n")).toBe(0);
  });

  it("records the ending it drew in the trace", () => {
    const drawn = Array.from({ length: 200 }, (_, seed) => generateWord({ seed, trace: true, syllableCount: 4, morphology: false }).trace!)
      .flatMap(trace => trace.structural.filter(event => event.event === "rootEnding")
        .map(event => ({ event, syllables: trace.stages.find(stage => stage.name === "engineDraws")!.after })));
    expect(drawn.length).toBeGreaterThan(50);
    for (const { event, syllables } of drawn) {
      const [before, last] = syllables.slice(event.syllableIndex);
      expect(event.ending).toBe([before.nucleus, before.coda, last.onset, last.nucleus, last.coda]
        .map(phones => phones.join(" ")).join("/"));
    }
  });
});
