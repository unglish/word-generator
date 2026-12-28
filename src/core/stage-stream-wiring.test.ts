import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import type { Word, WordGenerationOptions } from "../types.js";
import {
  attemptStageCount, stageCount, withShiftedStage, withStageDraws, withStageRuns, type StageDraws,
} from "../test-support/stage-stream-probe.js";
import {
  FINISHING_STAGES, followsRunOrder, plannedStress, stagesBefore, wordKind,
} from "../test-support/stage-run-order.js";
import { ATTEMPT_STAGES, WORD_STAGES, type Stage } from "./stage-streams.js";

const SEEDS = Array.from({ length: 200 }, (_, i) => 556_000 + i);

function untraced(word: Word): Omit<Word, "trace"> {
  const copy = { ...word };
  delete copy.trace;
  return copy;
}

function generate(options: WordGenerationOptions, stage?: Stage, attempts?: (attempt: number) => boolean): Word {
  const run = () => generateWord({ ...options, trace: true });
  return stage ? withShiftedStage(stage, run, attempts) : run();
}

const bridgeGenerator = createGenerator({
  ...englishConfig,
  root: {
    ...englishConfig.root,
    hiatusPolicy: {
      ...englishConfig.root.hiatusPolicy!, planGuardProbability: 0, fallbackBridgeOnsets: [["h", 1], ["j", 1]],
    },
  },
});

const boundaryGenerator = createGenerator({
  ...englishConfig,
  root: {
    ...englishConfig.root,
    medialCodaDrops: englishConfig.root.medialCodaDrops!.map((rule) => ({ ...rule, probability: 50 })),
  },
});

function probeStage(stage: Stage, seed: number, morphology: boolean, shifted = false): Word {
  const run = () => {
    const options = { seed, morphology, trace: true } as const;
    if (stage === "repair_vowel_hiatus") return bridgeGenerator.generateWord({ ...options, syllableCount: 3 });
    if (stage === "adjust_boundary") return boundaryGenerator.generateWord(options);
    return generate({ seed, morphology });
  };
  return shifted ? withShiftedStage(stage, run) : run();
}

const selected = (word: Word) => word.trace!.selection!.selectedAttempt;

describe("stage stream wiring (#556)", () => {
  const affixStages: ReadonlySet<Stage> = new Set(["plan_morphology", "plan_second_suffix", "preview_morphology"]);
  const unusedStages: ReadonlySet<Stage> = new Set(["engine_word"]);
  const stages: ReadonlyArray<[Stage, boolean]> = [
    ...[...WORD_STAGES, ...ATTEMPT_STAGES]
      .filter((stage) => !unusedStages.has(stage))
      .map((stage): [Stage, boolean] => [stage, affixStages.has(stage)]),
    ["render_pronunciation", true],
  ];

  it.each(stages)("%s reads its own stream (morphology %s)", (stage, morphology) => {
    const changes = (seed: number) =>
      JSON.stringify(untraced(probeStage(stage, seed, morphology, true))) !==
      JSON.stringify(untraced(probeStage(stage, seed, morphology)));
    const witness = Array.from({ length: 5_000 }, (_, i) => 556_000 + i).find(changes);
    expect(witness, `a word that shifting ${stage} changes`).toBeDefined();
  });

  it("shifting unused streams leaves default English words unchanged", () => {
    for (const stage of unusedStages) {
      for (const seed of [556_000, 556_001, 556_002, 556_010]) {
        expect(untraced(probeStage(stage, seed, false, true))).toEqual(
          untraced(probeStage(stage, seed, false)),
        );
      }
    }
  });

  it.each([false, true])("spelling and pronunciation streams leave each other and the root alone (morphology %s)", morphology => {
    let compared = 0;
    for (const seed of SEEDS) {
      const base = generate({ seed, morphology });
      const spelled = generate({ seed, morphology }, "spell");
      const rendered = generate({ seed, morphology }, "render_pronunciation");
      for (const word of [spelled, rendered]) {
        if (selected(word) !== selected(base)) continue;
        compared++;
        expect(word.lexical, `seed ${seed}`).toEqual(base.lexical);
      }
      if (selected(spelled) === selected(base)) expect(spelled.pronunciation, `seed ${seed}`).toBe(base.pronunciation);
      if (selected(rendered) === selected(base)) expect(rendered.written, `seed ${seed}`).toEqual(base.written);
    }
    expect(compared).toBeGreaterThan(SEEDS.length);
  });

  it.each([false, true])("runs every attempt's stages in the recorded order (morphology %s)", morphology => {
    for (const seed of SEEDS) {
      const { value, runs } = withStageRuns(() => generate({ seed, morphology }));
      for (const [attempt, runsForAttempt] of runs.entries()) {
        expect(followsRunOrder(wordKind(value), value.trace!.syllableCount, runsForAttempt, plannedStress(value)), `seed ${seed}, attempt ${attempt}: ${runsForAttempt.join(" > ")}`).toBe(true);
      }
    }
  });

  const shiftable = ATTEMPT_STAGES.filter(stage => stage !== "plan_shape" && stage !== "preview_morphology");
  it.each(shiftable)("shifting %s leaves the first attempt's earlier stages' draws alone", stage => {
    const counts = (word: Word, draws: StageDraws) => [
      ...WORD_STAGES.map(before => stageCount(draws, before)),
      ...stagesBefore(wordKind(word), word.trace!.syllableCount, stage, plannedStress(word))
        .map(before => attemptStageCount(draws, before, 0)),
    ];
    let drew = 0;
    for (let seed = 556_000; seed < 566_000 && drew < 25; seed++) {
      const base = withStageDraws(() => probeStage(stage, seed, true));
      if (!attemptStageCount(base.draws, stage, 0)) continue;
      const shifted = withStageDraws(() => probeStage(stage, seed, true, true));
      drew++;
      expect(counts(base.value, shifted.draws), `seed ${seed}`).toEqual(counts(base.value, base.draws));
    }
    expect(drew, `words whose first attempt draws from ${stage}`).toBe(25);
  });

  it("render_pronunciation uses the selected attempt's stream for affixed words", () => {
    const counts = { words: 0, changed: 0 };
    for (let seed = 556_000; seed < 566_000 && counts.words < 200; seed++) {
      const { value: base, draws } = withStageDraws(() => generate({ seed, morphology: true }));
      const chosen = selected(base);
      if (chosen === 0 || !FINISHING_STAGES[wordKind(base)].has("render_pronunciation") || !attemptStageCount(draws, "render_pronunciation", chosen)) continue;
      counts.words++;
      expect(untraced(generate({ seed, morphology: true }, "render_pronunciation", attempt => attempt !== chosen)), `seed ${seed}`)
        .toEqual(untraced(base));
      const shifted = generate({ seed, morphology: true }, "render_pronunciation", attempt => attempt === chosen);
      if (JSON.stringify(untraced(shifted)) !== JSON.stringify(untraced(base))) counts.changed++;
    }
    expect(counts.words).toBe(200);
    expect(counts.changed).toBeGreaterThanOrEqual(20);
  });
});
