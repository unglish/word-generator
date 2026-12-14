import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, validateConfig, validateJunction } from "../../index.js";
import { verifyBaseSpellingEvidence } from "../spelling-evidence.js";
import { classifySspViolation } from "../junction.js";

const disabled = { ...englishConfig, medialOnsetAlternations: undefined };
const control = createGenerator(disabled);

describe("medial root onsets after /ŋk/", () => {
  it.each([
    [625028566, "tanksoning", "tanctioning", "ʃ", 1],
    [625191777, "consinksive", "consinctive", "t", 2],
  ] as const)("changes only the licensed onset for seed %i", (seed, original, expected, target, index) => {
    const before = control.generateWord({ seed, trace: true });
    const word = generateWord({ seed, trace: true });
    expect(before.written.clean).toBe(original);
    expect(word.written.clean).toBe(expected);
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
    const seed = 2604199;
    const word = generateWord({ seed, trace: true });
    expect(word.written.clean).toBe("inksind");
    expect(word).toEqual(control.generateWord({ seed, trace: true }));
  });

  it("respects hard boundary and onset-rime bans even for configured replacements", () => {
    const seed = 625028566;
    const boundary = createGenerator({
      ...englishConfig,
      clusterConstraint: { ...englishConfig.clusterConstraint!, banned: [["k", "ʃ"]] },
    });
    const rime = createGenerator({
      ...englishConfig,
      codaConstraints: { ...englishConfig.codaConstraints, bannedOnsetRimeCombinations: [
        ...englishConfig.codaConstraints!.bannedOnsetRimeCombinations!,
        { onsetFinal: ["ʃ"], nucleus: ["ə"] },
      ] },
    });
    const affricate = createGenerator({
      ...englishConfig,
      medialOnsetAlternations: [{ coda: ["ŋ", "k"], source: "s", target: "tʃ", rimes: [["ə", "n"]] }],
    });
    for (const engine of [boundary, rime, affricate]) {
      expect(engine.generateWord({ seed }).written.clean).toBe("tanksoning");
    }
  });

  it("leaves most /ŋk.s/ joins intact in a seeded sample", { timeout: 30_000 }, () => {
    const counts = new Map<string, number>();
    for (let seed = 837040000; seed < 837045000; seed++) {
      const root = generateWord({ seed }).lexical!.root;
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
    expect(counts.get("s") ?? 0).toBeGreaterThan(sh + t);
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
