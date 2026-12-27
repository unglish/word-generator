import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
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

  it("records written parts that join into the word, in 600 words with both affixes", () => {
    const generator = createGenerator({
      ...englishConfig,
      morphology: { ...englishConfig.morphology!, templateWeights: { bare: 0, prefixed: 0, suffixed: 0, both: 1 } },
    });
    for (let seed = 0; seed < 600; seed++) {
      const word = generator.generateWord({ seed, trace: true });
      const realization = word.trace!.morphology!.realization!;
      expect(realization.emittedParts.map(part => part.text).join("")).toBe(word.written.clean);
      for (const role of ["prefix", "suffix"] as const) {
        expect(realization.assembledParts.find(part => part.role === role)!.text).toBe(realization[role]!.resolved.written);
      }
    }
  });
});
