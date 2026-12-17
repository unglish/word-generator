import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, validateConfig, validateJunction } from "../../index.js";
import { verifyBaseSpellingEvidence } from "../spelling-evidence.js";
import { classifySspViolation } from "../junction.js";
import { searchSeeds } from "../../test-support/find-example.js";
import { ruleStress } from "../../test-support/rule-stress.js";
import type { Phoneme, Syllable } from "../../types.js";

const disabled = { ...englishConfig, medialOnsetAlternations: undefined };
const control = createGenerator(disabled);
const noDrops = createGenerator({ ...englishConfig, medialCodaDrops: undefined });
const neither = createGenerator({ ...disabled, medialCodaDrops: undefined });
const joined = (phones: readonly Phoneme[]) => phones.map(p => p.sound).join();
const rules = englishConfig.medialOnsetAlternations!;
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

function licensedJoin(target: string) {
  return sJoin(syllable => rule(target).rimes.some(licensed => rime(syllable) === licensed.join()));
}

/** A join whose nucleus begins a licensed rime but whose complete rime is licensed by no rule. */
const partialRimeJoin = sJoin(syllable => {
  const licensed = rules.flatMap(r => r.rimes);
  return licensed.some(r => r[0] === syllable.nucleus[0].sound)
    && !licensed.some(r => r.join() === rime(syllable));
}, neither);

describe("medial root onsets after /ŋk/", () => {
  it.each(["ʃ", "t"] as const)("changes only the licensed /%s/ onset", target => {
    const { seed, index } = searchSeeds(
      { property: `a root /ŋk.s/ join before a rime licensed for /${target}/`, limit: 10_000 },
      licensedJoin(target),
    );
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
    expect(classifySspViolation(left, right, englishConfig)).toBeNull();
    expect(validateJunction(left, right, disabled)).toBe(false);
    verifyBaseSpellingEvidence(trace!.baseSpelling!, englishConfig);
  });

  it("keeps the exact coda, single onset and complete rime requirements", () => {
    const sounds = (...names: string[]) => names.map(name => englishConfig.phonemes.find(p => p.sound === name)!);
    expect(validateJunction(sounds("n", "k"), sounds("t"), englishConfig)).toBe(false);
    expect(validateJunction(sounds("ŋ", "k"), sounds("t", "r"), englishConfig)).toBe(false);
    expect(validateJunction(sounds("ŋ", "k"), sounds("tʃ"), englishConfig)).toBe(false);
    const { seed } = searchSeeds(
      { property: "a root /ŋk.s/ join before a rime that only begins like a licensed one", limit: 10_000 },
      partialRimeJoin,
    );
    const word = noDrops.generateWord({ seed, trace: true });
    expect(word).toEqual(neither.generateWord({ seed, trace: true }));
  });

  it("respects hard boundary and onset-rime bans even for configured replacements", () => {
    const { seed } = searchSeeds(
      { property: "a root /ŋk.s/ join before a rime licensed for /ʃ/", limit: 10_000 },
      licensedJoin("ʃ"),
    );
    const boundary = createGenerator({
      ...englishConfig,
      clusterConstraint: { ...englishConfig.clusterConstraint!, banned: [["k", "ʃ"]] },
    });
    const rimeBan = createGenerator({
      ...englishConfig,
      codaConstraints: { ...englishConfig.codaConstraints, bannedOnsetRimeCombinations: [
        ...englishConfig.codaConstraints!.bannedOnsetRimeCombinations!,
        { onsetFinal: ["ʃ"], nucleus: ["ə"] },
      ] },
    });
    const affricate = createGenerator({
      ...englishConfig,
      medialOnsetAlternations: [{ ...rule("ʃ"), target: "tʃ" }],
    });
    const original = control.generateWord({ seed }).written.clean;
    expect(generateWord({ seed }).written.clean).not.toBe(original);
    for (const engine of [boundary, rimeBan, affricate]) {
      expect(engine.generateWord({ seed }).written.clean).toBe(original);
    }
  });

  // Under fitted stress a /ʃ/ join is rare (one in 20,000 default words), so the sample
  // takes English's hand-set rule-based stress, which reaches every alternation.
  it("keeps both licensed alternatives more common together than plain /ŋk.s/", { timeout: 30_000 }, () => {
    const ruleStressed = createGenerator({ ...englishConfig, pronunciation: { ...englishConfig.pronunciation, stress: ruleStress({
      type: "ot", otConfig: { noise: 4, constraints: [
        { name: "WSP", weight: 3 }, { name: "ALIGN-LEFT", weight: 6.5 }, { name: "ALIGN-RIGHT", weight: 1 },
        { name: "NONFINALITY", weight: 12, nucleusWeightAdjustments: { "ɚ": 5.5 } }, { name: "NONINITIAL", weight: 8.5 },
      ] },
    }) } });
    const counts = new Map<string, number>();
    for (let seed = 837040000; seed < 837060000; seed++) {
      const root = ruleStressed.generateWord({ seed }).lexical!.root;
      for (let i = 1; i < root.length; i++) {
        const left = root[i - 1].coda;
        const right = root[i].onset;
        if (left.length !== 2 || left[0].sound !== "ŋ" || left[1].sound !== "k") continue;
        const onset = right.map(p => p.sound).join("");
        counts.set(onset, (counts.get(onset) ?? 0) + 1);
      }
    }
    const sh = counts.get("ʃ") ?? 0;
    const t = counts.get("t") ?? 0;
    expect(sh).toBeGreaterThan(0);
    expect(t).toBeGreaterThan(0);
    expect(counts.get("s") ?? 0).toBeLessThan(sh + t);
    expect(counts.get("tʃ") ?? 0).toBe(0);
  });

  it("rejects incomplete alternations", () => {
    const rule = englishConfig.medialOnsetAlternations![0];
    for (const invalid of [{ coda: [] }, { target: rule.source }, { rimes: [] }]) {
      expect(() => validateConfig({ ...englishConfig, medialOnsetAlternations: [{ ...rule, ...invalid }] }))
        .toThrow(/medialOnsetAlternations/);
    }
  });
});

describe("medial coda drops (#618)", () => {
  it("records the shortened coda and redraws from its surviving neighbour", () => {
    const seed = 3_113_001;
    const { trace, ...plain } = generateWord({ seed, trace: true });
    expect(plain).toEqual(generateWord({ seed }));
    expect(trace!.structural).toContainEqual(expect.objectContaining({
      event: "junctionBoundaryDrop", preDropCoda: ["ŋ", "k"], dropped: "k",
      remainingCoda: ["ŋ"], onset: ["s"], probability: 98,
    }));
    expect(trace!.structural).toContainEqual(expect.objectContaining({
      event: "onsetNeighborRedraw", previousPhoneBefore: "k", previousPhoneAfter: "ŋ",
      onsetBefore: ["s"], onsetAfter: ["k"],
    }));
    expect(joined(plain.lexical!.root[0].coda)).toBe("ŋ");
    verifyBaseSpellingEvidence(trace!.baseSpelling!, englishConfig);
  });

  it("preserves the complete /stɚ/ continuation and its trace", () => {
    const options = { seed: 3_181_289, trace: true };
    const word = generateWord(options);
    expect(word.lexical!.root.map(syl => joined([...syl.onset, ...syl.nucleus, ...syl.coda])))
      .toEqual(["s,ɪ,ŋ,k", "s,t,ɚ"]);
    expect(word).toEqual(noDrops.generateWord(options));
  });

  it("reduces internal /ŋk.s…/ on the same default seeds", { timeout: 30000 }, () => {
    function count(generator: typeof noDrops) {
      let hits = 0;
      for (let seed = 2_604_000; seed < 2_609_000; seed++) {
        const root = generator.generateWord({ seed }).lexical!.root;
        if (root.some((syl, i) => joined(syl.coda) === "ŋ,k" && root[i + 1]?.onset[0]?.sound === "s")) hits++;
      }
      return hits;
    }
    const before = count(noDrops);
    expect(before).toBeGreaterThan(5);
    expect(count(createGenerator(englishConfig))).toBeLessThan(before / 4);
  });

  it("rejects malformed drop rules", () => {
    const rule = englishConfig.medialCodaDrops![0];
    for (const invalid of [{ coda: ["k"] }, { onsetInitial: "" }, { keepBefore: [[]] }, { probability: 101 }]) {
      expect(() => validateConfig({ ...englishConfig, medialCodaDrops: [{ ...rule, ...invalid }] }))
        .toThrow(/medialCodaDrops/);
    }
  });
});
