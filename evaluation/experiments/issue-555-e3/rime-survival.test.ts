import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../../src/index.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "../../../src/core/engines/joint-rime-onset.js";
import {
  attributeStage,
  pickDrawnStage,
  rimeKey,
  rootSpan,
  surfaceRime,
  type StageSnap,
} from "./rime-survival.js";

describe("rime survival attribution (exported helpers)", () => {
  it("attributes seed 51 inacishigige root syl0 to repairStressedNuclei", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ONSET_ENGINE_ID,
    });
    const word = generateWord({ seed: 51, morphology: true, trace: true, mode: "lexicon" });
    expect(word.written.clean).toBe("inacishigige");
    expect(word.lexical?.rootSyllableStart).toBe(1);

    const stages = (word.trace?.stages ?? []) as StageSnap[];
    const drawn = pickDrawnStage(stages);
    expect(drawn).toBeDefined();
    const span = rootSpan(
      {
        profile: "test",
        seed: 51,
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
    const word = generateWord({ seed: 96, morphology: true, trace: true, mode: "lexicon" });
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
