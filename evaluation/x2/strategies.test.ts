import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGenerator, englishConfig } from "../../src/index.js";
import { withExperimentalRootStress, type AttemptObservation, type ExperimentalStress } from "../../src/core/experimental-root-stress.js";
import type { NucleusEligibilityTrace } from "../../src/core/trace.js";
import { expectSameWordsAndDraws } from "../../src/test-support/expect-same-draws.js";
import { findExample } from "../../src/test-support/find-example.js";
import { strategies } from "./strategies.js";
import { loadSampler } from "./stress-fit.js";

const fits = fileURLToPath(new URL("./fits/", import.meta.url));
const production = createGenerator(englishConfig);
const early: ExperimentalStress = {
  kind: "early", secondary: true,
  sample: ({ plans }) => plans.map((_, i) => i === 0 ? "ˈ" : i === 1 ? "ˌ" : undefined),
};
const options = { mode: "lexicon", morphology: false, syllableCount: 2 } as const;

describe("fitted root stress through the public generator", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("runs the complete production path in text mode and activates the fitted strategy in lexicon mode", async () => {
    vi.stubEnv("X2_RHYTHM_VARIANT", "stable-topup");
    vi.stubEnv("X2_RHYTHM_FIT", fits + "stable-topup.json");
    const presets = await strategies(fits, 5);
    for (const [arm, stress] of Object.entries(presets)) {
      const gen = createGenerator(withExperimentalRootStress(englishConfig, { stress }));
      for (const syllableCount of [1, 2, 4]) {
        for (const morphology of [false, true]) {
          const input = { seed: 32 + syllableCount, mode: "text", syllableCount, morphology, trace: true } as const;
          expectSameWordsAndDraws(() => gen.generateWord(input), () => production.generateWord(input), arm);
        }
      }
    }
    const gen = createGenerator(withExperimentalRootStress(englishConfig, { stress: presets.C }));
    const example = findExample(word => word.trace!.stages.some(stage =>
      stage.name === "x2SecondaryPlacement" && !stage.before.some(s => s.stress === "ˌ")
      && stage.after.some(s => s.stress === "ˌ")), {
      property: "a stable-vowel secondary added after alternation", generator: gen,
      options: { ...options, syllableCount: 4 }, limit: 80,
    });
    const { mode, ...implicitMode } = example.options;
    expect(mode).toBe("lexicon");
    expectSameWordsAndDraws(() => gen.generateWord(implicitMode), () => gen.generateWord(example.options), "default mode");
    expectSameWordsAndDraws(() => gen.generateWord(example.options),
      () => gen.generateWord({ ...example.options, trace: false }), "observing fitted placement");
  });

  it.each(["early", "late"] as const)("records the %s template fallback on every attempt and uses ordinary stress", timing => {
    const unsupported = loadSampler({ exact: [], byLength: [] });
    const place = vi.fn(() => [0]);
    const stress: ExperimentalStress = timing === "early"
      ? { kind: "early", sample: unsupported, secondary: true, rhythm: { phase: "after-alternation", place } }
      : { kind: "late", sample: unsupported };
    const attempts: AttemptObservation[] = [];
    const gen = createGenerator(withExperimentalRootStress(englishConfig, { stress, observeAttempt: item => attempts.push(item) }));
    const retry = findExample(word => word.trace!.attempts > 0, {
      property: "a production root with a retry", options, generator: production, limit: 20,
    });
    for (const input of [retry.options, { ...retry.options, syllableCount: 1 }]) {
      attempts.length = 0;
      const [word] = expectSameWordsAndDraws(() => gen.generateWord(input),
        () => production.generateWord({ ...input, trace: false }), "unsupported template");
      const trace = word.trace;
      assert(trace?.selection);
      expect(attempts.map(a => a.attempt)).toEqual(Array.from({ length: trace.selection.attemptsExecuted }, (_, i) => i));
      for (const attempt of attempts) {
        expect(attempt.trace.structural.filter(e => e.event === "stressTemplateFallback")).toEqual([
          { event: "stressTemplateFallback", mode: "lexicon", timing },
        ]);
      }
      expect(trace.structural).toEqual(attempts[trace.selection.selectedAttempt].trace.structural);
      expect(trace.structural.some(e => e.event === "nucleusEligibility")).toBe(false);
      expect(trace.repairs.some(r => r.rule.startsWith("x2"))).toBe(false);
    }
    expect(place).not.toHaveBeenCalled();
  });

  it.each(["kept", "redrawn"] as const)("reports a %s nucleus and counts only a changed vowel as a repair", outcome => {
    const gen = createGenerator(withExperimentalRootStress(englishConfig, { stress: early }));
    const example = findExample(word => word.trace!.structural.some(e =>
      e.event === "nucleusEligibility" && e.syllableIndex === 0 && e.outcome === outcome), {
      property: outcome + " primary vowel", generator: gen, options, limit: 60,
    });
    const trace = example.word.trace!;
    const decision = trace.structural.find((e): e is NucleusEligibilityTrace =>
      e.event === "nucleusEligibility" && e.syllableIndex === 0);
    assert(decision);
    const ban = englishConfig.pronunciation.stress.nucleus.stressedNucleusBan!;
    expect(ban.includes(decision.original)).toBe(outcome === "redrawn");
    expect(ban).not.toContain(decision.selected);
    expect(decision.selected === decision.original).toBe(outcome === "kept");
    const repairs = trace.repairs.filter(r => r.rule.startsWith("x2Eligibility/") && r.detail === "0");
    expect(repairs).toEqual(outcome === "kept" ? [] : [
      { rule: "x2Eligibility/redrawn", before: decision.original, after: decision.selected, detail: "0" },
    ]);
    expect(trace.summary.repairCount).toBe(trace.repairs.length);
    expectSameWordsAndDraws(() => gen.generateWord(example.options),
      () => gen.generateWord({ ...example.options, trace: false }), "observing nucleus selection");
  });

  it("reports an empty secondary pool, retains the vowel, and lets ordinary stress repair clear the mark", () => {
    const pronunciation = englishConfig.pronunciation;
    const stress = { ...pronunciation.stress, nucleus: {
      ...pronunciation.stress.nucleus, secondaryStressBan: [...englishConfig.phonemeMaps.nucleus.keys()],
    } };
    const gen = createGenerator(withExperimentalRootStress({
      ...englishConfig, pronunciation: { ...pronunciation, stress },
    }, { stress: early }));
    const word = gen.generateWord({ ...options, seed: 7, trace: true });
    const trace = word.trace!;
    const decision = trace.structural.find((e): e is NucleusEligibilityTrace =>
      e.event === "nucleusEligibility" && e.syllableIndex === 1);
    assert(decision);
    expect(decision).toMatchObject({ outcome: "empty", selected: decision.original });
    expect(trace.repairs.filter(r => r.rule.startsWith("x2Eligibility/") && r.detail === "1")).toEqual([]);
    expect(trace.stages.find(s => s.name === "applyStress")?.after[1].stress).toBe("ˌ");
    expect(word.lexical!.root[1].stress).toBeUndefined();
  });
});
