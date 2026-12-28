import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, validateConfig, validateJunction } from "../../index.js";
import { classifySspViolation } from "../junction.js";
import { junctionSonority } from "../config-sections.js";
import { searchSeeds } from "../../test-support/find-example.js";
import type { Phoneme, Syllable } from "../../types.js";

const disabled = { ...englishConfig, root: { ...englishConfig.root, medialOnsetAlternations: undefined } };
const control = createGenerator(disabled);
const noDrops = createGenerator({ ...englishConfig, root: { ...englishConfig.root, medialCodaDrops: undefined } });
const neither = createGenerator({ ...disabled, root: { ...disabled.root, medialCodaDrops: undefined } });
const joined = (phones: readonly Phoneme[]) => phones.map(p => p.sound).join();
const rules = englishConfig.root.medialOnsetAlternations!;
const rule = (target: string) => rules.find(r => r.target === target)!;
const rime = (syllable: Syllable) => joined([...syllable.nucleus, ...syllable.coda]);

/** Finds a control root with an /ŋk.s/ join whose following syllable passes `test`. */
function sJoin(test: (syllable: Syllable) => boolean, generator = control) {
  return (seed: number) => {
    const root = generator.generateWord({ seed }).lexical!.root;
    const index = root.findIndex((syllable, i) => i > 0
      && joined(root[i - 1].coda) === rules[0].coda.join()
      && joined(syllable.onset) === rules[0].source
      && test(syllable));
    return index > 0 ? { seed, index } : undefined;
  };
}

/** Where each search starts, just before its first example, because these joins are rare: one root in 15,000 for /ʃ/. A search that starts too late only takes longer. */
const FIRST_SEEDS = { "ʃ": 19_900, t: 600 };

function findLicensedJoin(target: keyof typeof FIRST_SEEDS) {
  return searchSeeds(
    { property: `a root /ŋk.s/ join before a rime licensed for /${target}/`, firstSeed: FIRST_SEEDS[target], limit: 30_000 },
    sJoin(syllable => rule(target).rimes.some(licensed => rime(syllable) === licensed.join())),
  );
}

/** A join whose nucleus begins a licensed rime but whose complete rime is licensed by no rule. */
const partialRimeJoin = sJoin(syllable => {
  const licensed = rules.flatMap(r => r.rimes);
  return licensed.some(r => r[0] === syllable.nucleus[0].sound)
    && !licensed.some(r => r.join() === rime(syllable));
}, neither);

describe("medial root onsets after /ŋk/", () => {
  it.each(["ʃ", "t"] as const)("changes only the licensed /%s/ onset", target => {
    const { seed, index } = findLicensedJoin(target);
    const before = control.generateWord({ seed, trace: true });
    const word = generateWord({ seed, trace: true });
    const { trace, ...plain } = word;
    expect(plain).toEqual(generateWord({ seed }));
    expect(trace!.selection!.selectedAttempt).toBe(before.trace!.selection!.selectedAttempt);
    const stage = trace!.stages.find(s => s.name === "alternateMedialOnset")!;
    const prior = structuredClone(stage.before);
    expect(prior[index].onset).toEqual(["s"]);
    prior[index].onset = [target];
    expect(stage.after).toEqual(prior);
    expect(trace!.repairs).toContainEqual(expect.objectContaining({
      rule: "alternateMedialOnset", before: "s", after: target,
    }));
    const root = word.lexical!.root;
    const left = root[index - 1].coda;
    const right = root[index].onset;
    expect(left.map(p => p.sound)).toEqual(["ŋ", "k"]);
    expect(right.map(p => p.sound)).toEqual([target]);
    expect(validateJunction(left, right, englishConfig)).toBe(true);
    expect(classifySspViolation(left, right, junctionSonority(englishConfig))).toBeNull();
    expect(validateJunction(left, right, disabled)).toBe(false);
  });

  it("keeps the exact coda, single onset and complete rime requirements", () => {
    const sounds = (...names: string[]) => names.map(name => englishConfig.phonology.phonemes.find(p => p.sound === name)!);
    expect(validateJunction(sounds("n", "k"), sounds("t"), englishConfig)).toBe(false);
    expect(validateJunction(sounds("ŋ", "k"), sounds("t", "r"), englishConfig)).toBe(false);
    expect(validateJunction(sounds("ŋ", "k"), sounds("tʃ"), englishConfig)).toBe(false);
    const { seed } = searchSeeds(
      { property: "a root /ŋk.s/ join before a rime that only begins like a licensed one", firstSeed: 2_500, limit: 10_000 },
      partialRimeJoin,
    );
    const word = noDrops.generateWord({ seed, trace: true });
    expect(word).toEqual(neither.generateWord({ seed, trace: true }));
  });

  it("respects hard boundary and onset-rime bans even for configured replacements", () => {
    const { seed } = findLicensedJoin("ʃ");
    const boundary = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        clusterConstraint: { ...englishConfig.phonology.clusterConstraint!, banned: [["k", "ʃ"]] },
      },
    });
    const rimeBan = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        codaConstraints: { ...englishConfig.phonology.codaConstraints, bannedOnsetRimeCombinations: [
          ...englishConfig.phonology.codaConstraints!.bannedOnsetRimeCombinations!,
          { onsetFinal: ["ʃ"], nucleus: ["ə"] },
        ] },
      },
    });
    const affricate = createGenerator({
      ...englishConfig,
      root: {
        ...englishConfig.root,
        medialOnsetAlternations: [{ ...rule("ʃ"), target: "tʃ" }],
      },
    });
    const original = control.generateWord({ seed }).written.clean;
    expect(generateWord({ seed }).written.clean).not.toBe(original);
    for (const engine of [boundary, rimeBan, affricate]) {
      expect(engine.generateWord({ seed }).written.clean).toBe(original);
    }
  });

  it("rejects incomplete alternations", () => {
    const rule = englishConfig.root.medialOnsetAlternations![0];
    for (const invalid of [{ coda: [] }, { target: rule.source }, { rimes: [] }]) {
      expect(() => validateConfig({ ...englishConfig, root: { ...englishConfig.root, medialOnsetAlternations: [{ ...rule, ...invalid }] } }))
        .toThrow(/medialOnsetAlternations/);
    }
  });
});

describe("medial coda drops (#618)", () => {
  it("records the shortened coda and redraws from its surviving neighbour", () => {
    const seed = 50_531;
    const { trace, ...plain } = generateWord({ seed, trace: true });
    expect(plain).toEqual(generateWord({ seed }));
    expect(trace!.structural).toContainEqual(expect.objectContaining({
      event: "junctionBoundaryDrop", preDropCoda: ["ŋ", "k"], dropped: "k",
      remainingCoda: ["ŋ"], onset: ["s"], probability: 98,
    }));
    expect(trace!.structural).toContainEqual(expect.objectContaining({
      event: "onsetNeighborRedraw", previousPhoneBefore: "k", previousPhoneAfter: "ŋ",
      onsetBefore: ["s"], onsetAfter: [],
    }));
    expect(joined(plain.lexical!.root[0].coda)).toBe("ŋ");
  });

  it("preserves the complete /stɚ/ continuation and its trace", () => {
    const options = { seed: 3_358_460, trace: true };
    const word = generateWord(options);
    expect(word.lexical!.root.map(syl => joined([...syl.onset, ...syl.nucleus, ...syl.coda])))
      .toEqual(["s,ʌ,ŋ,k", "s,t,ɚ"]);
    expect(word).toEqual(noDrops.generateWord(options));
  });

  it("reduces internal /ŋk.s…/ on the same default seeds", () => {
    const hasJoin = (generator: typeof noDrops) => (seed: number) => {
      const { root } = generator.generateWord({ seed, morphology: false }).lexical!;
      return root.some((syl, i) => joined(syl.coda) === "ŋ,k" && root[i + 1]?.onset[0]?.sound === "s");
    };
    const before = Array.from({ length: 5_000 }, (_, i) => 2_604_000 + i).filter(hasJoin(noDrops));
    expect(before.length).toBeGreaterThan(5);
    expect(before.filter(hasJoin(createGenerator(englishConfig))).length).toBeLessThan(before.length / 4);
  });

  it("rejects malformed drop rules", () => {
    const rule = englishConfig.root.medialCodaDrops![0];
    for (const invalid of [{ coda: ["k"] }, { onsetInitial: "" }, { keepBefore: [[]] }, { probability: 101 }]) {
      expect(() => validateConfig({ ...englishConfig, root: { ...englishConfig.root, medialCodaDrops: [{ ...rule, ...invalid }] } }))
        .toThrow(/medialCodaDrops/);
    }
  });
});
