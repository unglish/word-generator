import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../../src/index.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "../../../src/core/engines/joint-rime-onset.js";
import { findExample } from "../../../src/test-support/find-example.js";
import { ruleStress } from "../../../src/test-support/rule-stress.js";
import {
  attributeStage,
  pickDrawnStage,
  rimeKey,
  rootSpan,
  surfaceRime,
  type StageSnap,
} from "./rime-survival.js";

describe("rime survival attribution (exported helpers)", () => {
  it("attributes a prefixed root's syl0 to repairStressedNuclei", () => {
    // Fitted stress is planned before the vowels and needs no repair, so this
    // takes English's hand-set rule-based stress, which can stress a weak vowel.
    const generator = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ONSET_ENGINE_ID,
      pronunciation: { ...englishConfig.pronunciation, stress: ruleStress({
        type: "ot", otConfig: { noise: 4, constraints: [
          { name: "WSP", weight: 3 }, { name: "ALIGN-LEFT", weight: 6.5 }, { name: "ALIGN-RIGHT", weight: 1 },
          { name: "NONFINALITY", weight: 12, nucleusWeightAdjustments: { "ɚ": 5.5 } }, { name: "NONINITIAL", weight: 8.5 },
        ] },
      }) },
    });
    const { seed, word } = findExample(
      ({ lexical, trace }) => lexical?.rootSyllableStart === 1
        && trace!.repairs.length === 1
        && trace!.repairs[0].rule === "repairStressedNuclei"
        && trace!.repairs[0].nucleusReplacement?.syllableIndex === 0,
      {
        property: "a one-syllable prefix before a root whose only repair is a stressed nucleus in syl0",
        limit: 5_000,
        generator,
        options: { morphology: true },
      },
    );

    const stages = (word.trace?.stages ?? []) as StageSnap[];
    const drawn = pickDrawnStage(stages);
    expect(drawn).toBeDefined();
    const span = rootSpan(
      {
        profile: "test",
        seed,
        drawIndex: 0,
        word: {
          syllables: word.syllables,
          lexical: word.lexical
            ? {
                rootSyllableStart: word.lexical.rootSyllableStart,
                root: word.lexical.root as unknown[],
              }
            : undefined,
          trace: word.trace,
        },
      },
      drawn!.after.length,
    );
    expect(span.start).toBe(1);
    expect(span.count).toBe(drawn!.after.length);

    const rootFinal = word.syllables.slice(span.start, span.start + span.count);
    const attributions: string[] = [];
    for (let i = 0; i < span.count; i++) {
      const before = rimeKey(drawn!.after[i]!);
      const after = surfaceRime(rootFinal[i]!);
      attributions.push(
        attributeStage(stages, drawn!.name, span.start, i, before, after, span.count),
      );
    }
    expect(attributions[0]).toBe("repairStressedNuclei");
    expect(attributions.slice(1).every((a) => a === "survived")).toBe(true);
  });

  it("keeps seed 96 prefixed survival aligned to the root span", () => {
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    const word = generateWord({ seed: 96, morphology: true, trace: true });
    expect(word.written.clean.startsWith("pre")).toBe(true);
    expect(word.lexical?.rootSyllableStart).toBeGreaterThan(0);

    const stages = (word.trace?.stages ?? []) as StageSnap[];
    const drawn = pickDrawnStage(stages);
    expect(drawn).toBeDefined();
    const span = rootSpan(
      {
        profile: "test",
        seed: 96,
        drawIndex: 0,
        word: {
          syllables: word.syllables,
          lexical: word.lexical
            ? {
                rootSyllableStart: word.lexical.rootSyllableStart,
                root: word.lexical.root as unknown[],
              }
            : undefined,
          trace: word.trace,
        },
      },
      drawn!.after.length,
    );
    const rootFinal = word.syllables.slice(span.start, span.start + span.count);
    expect(rootFinal.length).toBe(span.count);
    for (let i = 0; i < span.count; i++) {
      const before = rimeKey(drawn!.after[i]!);
      const after = surfaceRime(rootFinal[i]!);
      expect(
        attributeStage(stages, drawn!.name, span.start, i, before, after, span.count),
      ).toBe("survived");
    }
  });
});
