import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWord } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";

describe("resolved morphology survives final cleanup", () => {
  it("selects the im- allomorph of in- before bilabials and keeps snapshots detached", () => {
    const morphology = englishConfig.morphology!;
    const generator = createGenerator({
      ...englishConfig,
      morphology: {
        ...morphology,
        prefixes: morphology.prefixes.filter(affix => affix.written === "in"),
        templateWeights: { bare: 0, prefixed: 1, suffixed: 0, both: 0 },
      },
    });
    const { word, options } = findExample(
      candidate => candidate.trace?.morphology?.realization?.prefix?.resolved.written === "im",
      { generator, property: "in- assimilated to im-", limit: 300 },
    );
    const original = structuredClone(word);
    const realization = word.trace!.morphology!.realization!;
    const prefix = realization.prefix!;
    expect(prefix.planned.written).toBe("in");
    expect(prefix.resolved.phonemes).toEqual(["ɪ", "m"]);
    expect(["m", "b", "p"]).toContain(prefix.boundaryPhoneme!.sound);
    expect(word.written.clean.startsWith("im")).toBe(true);
    expect(word.syllables[0].coda.map(phone => phone.sound)).toEqual(["m"]);

    const boundary = prefix.boundaryPhoneme!;
    expect(Object.keys(boundary).sort()).toEqual(["mannerOfArticulation", "placeOfArticulation", "sound", "voiced"]);
    const expectedSound = boundary.sound;
    boundary.sound = "changed";
    prefix.resolved.phonemes[0] = "changed";
    realization.emittedParts[0].text = "changed";
    expect(word.syllables[1].onset[0].sound).toBe(expectedSound);
    expect(generator.generateWord(options)).toEqual(original);
  });

  it("keeps tracing observational and seeded calls deterministic", () => {
    for (let seed = 0; seed < 50; seed++) {
      const traced = generateWord({ seed, morphology: true, trace: true });
      const plain = generateWord({ seed, morphology: true });
      expect({ ...traced, trace: undefined }).toEqual(plain);
    }
  });

  it("records root, prefix, and suffix emitted parts matching written output across a stream", { timeout: 30_000 }, () => {
    const rand = createSeededRng(20260926);
    let affixed = 0;
    let selectedIm = 0;
    for (let i = 0; i < 4_000; i++) {
      const word = generateWord({ rand, trace: true });
      const realization = word.trace!.morphology?.realization;
      if (!realization) continue;
      affixed++;
      expect(realization.emittedParts.map(part => part.text).join("")).toBe(word.written.clean);
      for (const role of ["prefix", "suffix"] as const) {
        const selection = realization[role];
        if (!selection) continue;
        expect(realization.assembledParts.find(part => part.role === role)!.text).toBe(selection.resolved.written);
        if (role === "prefix" && selection.resolved.written === "im") {
          selectedIm++;
          expect(word.written.clean.startsWith("im")).toBe(true);
        }
      }
    }
    expect(affixed).toBeGreaterThan(1500);
    expect(selectedIm).toBeGreaterThan(0);
  });
});
