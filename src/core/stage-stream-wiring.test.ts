/**
 * Checks that each generation stage draws from its own stream (#556).
 *
 * The stage stream probe shifts one stage's draws (`(r + 0.5) % 1`). Shifting a
 * stage must change some words, which shows the stage reads its own stream;
 * shifting it must leave what it cannot affect alone, which shows no other
 * stage reads it.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, DEFAULT_ROOT_REPAIRS } from "../index.js";
import type { Word, WordGenerationOptions } from "../types.js";
import {
  attemptStageCount, stageCount, withShiftedStage, withStageDraws, withStageRuns, type StageDraws,
} from "../test-support/stage-stream-probe.js";
import { withPhonemeWeights } from "../test-support/phoneme-weights.js";
import { FINISHING_STAGES, followsRunOrder, stagesBefore, wordKind, type WordKind } from "../test-support/stage-run-order.js";
import { ATTEMPT_STAGES, createWordStreams, WORD_STAGES, type Stage } from "./stage-streams.js";
import { legacyEnglishConfig } from "../test-support/legacy-english.js";

const { generateWord } = createGenerator({ ...legacyEnglishConfig, rootEngine: "joint-rime-onset" });

const SEEDS = Array.from({ length: 300 }, (_, i) => 556_000 + i);

function untraced(word: Word): Omit<Word, "trace"> {
  const copy = { ...word };
  delete copy.trace;
  return copy;
}

function generate(options: WordGenerationOptions, stage?: Stage, attempts?: (attempt: number) => boolean): Word {
  const run = () => generateWord({ ...options, trace: true });
  return stage ? withShiftedStage(stage, run, attempts) : run();
}

// English always chooses /h/. Two equally weighted alternatives make a shifted
// hiatus draw observable. Three vowels and no planned consonants force two rolls.
// Without the /h/ repair both bridges stay legal after every vowel, so the roll
// alone picks one.
const bridgeGenerator = createGenerator({
  ...legacyEnglishConfig,
  rootEngine: "legacy-weighted",
  rootRepairs: DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel"),
  phonemeLengthWeights: [[3, 1]],
  phonemeToSyllableWeights: { 3: [[3, 1]] },
  hiatusPolicy: {
    ...legacyEnglishConfig.hiatusPolicy!, planGuardProbability: 0, fallbackBridgeOnsets: [["h", 1], ["j", 1]],
  },
});

// Four CVC syllables with /t.k/ joins. Both stops have equal sonority here,
// and the junction is legal, so the probabilistic drop is the deciding roll.
const one: [number, number][] = [[1, 1]];
const boundaryGenerator = createGenerator({
  ...withPhonemeWeights(legacyEnglishConfig, phone => ({
    ...phone,
    onset: phone.onset && phone.sound !== "k" ? 0 : phone.onset,
    coda: phone.coda && phone.sound !== "t" ? 0 : phone.coda,
  })),
  rootEngine: "legacy-weighted",
  rootRepetition: undefined,
  sonorityHierarchy: { ...legacyEnglishConfig.sonorityHierarchy, placeOfArticulation: {}, voicedBonus: 0, tenseBonus: 0 },
  phonemeLengthWeights: [[12, 1]],
  phonemeToSyllableWeights: { 12: [[4, 1]] },
  generationWeights: {
    ...legacyEnglishConfig.generationWeights,
    onsetLength: { monosyllabic: one, followingNucleus: one, default: one },
    codaLength: {
      monosyllabic: {}, monosyllabicDefault: one, polysyllabicNonzero: one,
      zeroWeightEndOfWord: 0, zeroWeightMidWord: 0,
    },
    boundaryPolicy: { equalSonorityDrop: 50, risingCodaDrop: 0 },
  },
});

function probeStage(stage: Stage, seed: number, morphology: boolean, shifted = false): Word {
  const run = () => {
    const options = { seed, morphology, trace: true } as const;
    if (stage === "repair_vowel_hiatus") return bridgeGenerator.generateWord({ ...options, syllableCount: 3 });
    if (stage === "adjust_boundary") return boundaryGenerator.generateWord({ ...options, syllableCount: 4 });
    return generate({ seed, morphology });
  };
  return shifted ? withShiftedStage(stage, run) : run();
}

const selected = (word: Word) => word.trace!.selection!.selectedAttempt;
const gapSpelled = (word: Word) => word.trace!.repairs.some(repair => repair.rule.startsWith("gapSpelling:"));

describe("stage stream wiring (#556)", () => {
  // Every stage, with the morphology setting under which it draws. A bare and
  // an affixed word render their pronunciation at different points, so that
  // stage is checked under both.
  const affixStages: ReadonlySet<Stage> = new Set(["plan_morphology", "preview_morphology"]);
  // engine_word is reserved for per-word engine templates; legacy draws nothing,
  // so shifting it cannot change a word (covered separately below).
  const stages: ReadonlyArray<[Stage, boolean]> = [
    ...[...WORD_STAGES, ...ATTEMPT_STAGES]
      .filter((stage) => stage !== "engine_word")
      .map((stage): [Stage, boolean] => [stage, affixStages.has(stage)]),
    ["render_pronunciation", true],
  ];

  // preview_morphology draws only for hiatus bridges and rare re-picks, so the
  // search runs past the shared sample.
  it.each(stages)("%s reads its own stream (morphology %s)", (stage, morphology) => {
    const changes = (seed: number) =>
      JSON.stringify(untraced(probeStage(stage, seed, morphology, true))) !==
      JSON.stringify(untraced(probeStage(stage, seed, morphology)));
    const witness = Array.from({ length: 5_000 }, (_, i) => 556_000 + i).find(changes);
    expect(witness, `a word that shifting ${stage} changes`).toBeDefined();
  });

  it("shifting the unused engine_word stream leaves default English words unchanged", () => {
    for (const seed of [556_000, 556_001, 556_002, 556_010, 556_100]) {
      expect(untraced(probeStage("engine_word", seed, false, true))).toEqual(
        untraced(probeStage("engine_word", seed, false)),
      );
    }
  });

  // A bare word's gap spellings match its realized syllables, so pronunciation
  // draws can change which applies; the spelling is compared without them.
  it.each([false, true])("spelling and pronunciation streams leave each other and the root alone (morphology %s)", morphology => {
    let compared = 0;
    for (const seed of SEEDS) {
      const base = generate({ seed, morphology });
      const spelled = generate({ seed, morphology }, "spell");
      const finalized = generate({ seed, morphology }, "finalize_root_spelling");
      const rendered = generate({ seed, morphology }, "render_pronunciation");
      for (const word of [spelled, finalized, rendered]) {
        if (selected(word) !== selected(base)) continue;
        compared++;
        expect(word.lexical, `seed ${seed}`).toEqual(base.lexical);
      }
      if (selected(spelled) === selected(base)) expect(spelled.pronunciation, `seed ${seed}`).toBe(base.pronunciation);
      expect(finalized.pronunciation, `seed ${seed}`).toBe(base.pronunciation);
      if (selected(rendered) === selected(base) && !gapSpelled(base) && !gapSpelled(rendered))
        expect(rendered.written, `seed ${seed}`).toEqual(base.written);
    }
    expect(compared).toBeGreaterThan(SEEDS.length);
  });

  it.each([false, true])("runs every attempt's stages in the recorded order (morphology %s)", morphology => {
    for (const seed of SEEDS) {
      const { value, runs } = withStageRuns(() => generate({ seed, morphology }));
      for (const [attempt, stages] of runs.entries()) {
        expect(followsRunOrder(wordKind(value), value.trace!.syllableCount, stages), `seed ${seed}, attempt ${attempt}: ${stages.join(" > ")}`).toBe(true);
      }
    }
  });

  // The golden fixture records first-attempt draws per stage on this property:
  // a change to one stage leaves the draws of every stage that runs before it.
  // preview_morphology is left out: its first attempt draws in about one word in
  // 1,000, too rarely for this search. Its own-stream test above still covers it.
  const shiftable = ATTEMPT_STAGES.filter(stage => stage !== "plan_shape" && stage !== "preview_morphology");
  it.each(shiftable)("shifting %s leaves the first attempt's earlier stages' draws alone", stage => {
    const counts = (kind: WordKind, syllables: number, draws: StageDraws) => [
      ...WORD_STAGES.map(before => stageCount(draws, before)),
      ...stagesBefore(kind, syllables, stage).map(before => attemptStageCount(draws, before, 0)),
    ];
    // Only words whose first attempt draws from the shifted stage can show a moved draw.
    let drew = 0;
    for (let seed = 556_000; seed < 566_000 && drew < 40; seed++) {
      const base = withStageDraws(() => probeStage(stage, seed, true));
      if (!attemptStageCount(base.draws, stage, 0)) continue;
      const shifted = withStageDraws(() => probeStage(stage, seed, true, true));
      const kind = wordKind(base.value);
      drew++;
      expect(counts(kind, base.value.trace!.syllableCount, shifted.draws), `seed ${seed}`).toEqual(counts(kind, base.value.trace!.syllableCount, base.draws));
    }
    expect(drew, `words whose first attempt draws from ${stage}`).toBe(40);
  });

  it("redraws an onset after a boundary roll and before end-of-root repairs", () => {
    // The complete root is drawn first. A boundary change can then redraw an onset.
    const witnessed = SEEDS.some(seed => {
      const { runs } = withStageRuns(() => generate({ seed, syllableCount: 4, morphology: false }));
      return runs.some((attempt) => {
        const firstAdjust = attempt.indexOf("adjust_boundary");
        const lastSelect = attempt.lastIndexOf("select_segments");
        return firstAdjust > 0 && lastSelect >= 0 && lastSelect > firstAdjust;
      });
    });
    expect(witnessed).toBe(true);
    for (const kind of ["affixed", "bare"] as const) {
      expect(followsRunOrder(kind, 3, ["select_segments", "repair_vowel_hiatus", "adjust_boundary"])).toBe(false);
      expect(followsRunOrder(kind, 3, ["select_segments", "assign_stress", "adjust_boundary"])).toBe(false);
    }
  });

  it("uses successive boundary rolls from the selected attempt for its three eligible joins", () => {
    let laterAttempts = 0;
    for (const seed of SEEDS.slice(0, 20)) {
      const { value, draws } = withStageDraws(() => probeStage("adjust_boundary", seed, false));
      const attempt = selected(value);
      if (attempt > 0) laterAttempts++;
      const rand = createWordStreams(createSeededRng(seed)).attempt(attempt)("adjust_boundary");
      const expected = [1, 2, 3].filter(() => rand() < 0.5);
      const dropped = value.trace!.structural.flatMap(e => e.event === "boundaryDrop" ? [e.rightSyllableIndex] : []);
      expect(dropped, `seed ${seed}`).toEqual(expected);
      for (const counts of draws.attempts) expect(counts.adjust_boundary).toBe(3);
    }
    expect(laterAttempts).toBeGreaterThan(0);
  });

  it("chooses both bridges from the selected attempt's successive hiatus rolls", () => {
    let laterAttempts = 0;
    for (const seed of SEEDS.slice(0, 20)) {
      const { value, draws } = withStageDraws(() => probeStage("repair_vowel_hiatus", seed, false));
      const attempt = selected(value);
      if (attempt > 0) laterAttempts++;
      const rand = createWordStreams(createSeededRng(seed)).attempt(attempt)("repair_vowel_hiatus");
      const expected = [rand(), rand()].map(r => r < 0.5 ? "h" : "j");
      const events = value.trace!.structural.flatMap(e => e.event === "vowelHiatusFallback" ? [e.inserted] : []);
      expect(events, `seed ${seed}`).toEqual(expected);
      for (const counts of draws.attempts) {
        expect(counts.repair_vowel_hiatus).toBe(2);
        expect(counts.adjust_boundary ?? 0).toBe(0);
      }
    }
    expect(laterAttempts).toBeGreaterThan(0);
  });

  it("draws a bare word's gap spelling choice from its spell stream", () => {
    const generator = createGenerator({
      ...legacyEnglishConfig,
      phonemeLengthWeights: [[3, 1]],
      phonemeToSyllableWeights: { 3: [[1, 1]] },
      gapSpellings: ["braw", "brau"].map(replacement => ({
        name: replacement, phonemes: ["b", "r", "ɔ"], replacement, weight: 50, targetLayer: "grapheme" as const,
      })),
    });
    const run = () => generator.generateWord({ morphology: false, syllableCount: 1, trace: true, seed: 709 });
    const base = run();
    expect(base.trace!.repairs).toContainEqual(expect.objectContaining({ rule: "gapSpelling:braw" }));
    expect(withShiftedStage("render_pronunciation", run).written).toEqual(base.written);
    const spelled = withShiftedStage("spell", run);
    expect(spelled.trace!.repairs).toContainEqual(expect.objectContaining({ rule: "gapSpelling:brau" }));
    expect(selected(spelled)).toBe(selected(base));
    expect(spelled.lexical).toEqual(base.lexical);
    expect(base.written.clean).toBe("braw");
    expect(spelled.written.clean).toBe("brau");
  });

  // A finishing stage runs once, for the selected attempt, after every attempt
  // has run. Only words whose selected attempt is a later one, and whose
  // finishing stage draws, can tell its streams apart from attempt 0's or the
  // last attempt's. Medial doubling draws for about one such word in 120.
  it.each([
    { stage: "finalize_root_spelling", morphology: false, words: 15, changed: 5, notLast: 0 },
    { stage: "finalize_root_spelling", morphology: true, words: 15, changed: 5, notLast: 0 },
    { stage: "render_pronunciation", morphology: true, words: 300, changed: 50, notLast: 3 },
  ] as const)("$stage uses the selected attempt's stream (morphology $morphology)", ({
    stage, morphology, words, changed, notLast,
  }) => {
    const counts = { words: 0, changed: 0, notLast: 0 };
    for (let seed = 556_000; seed < 566_000 && counts.words < words; seed++) {
      const { value: base, draws } = withStageDraws(() => generate({ seed, morphology }));
      const chosen = selected(base);
      if (chosen === 0 || !FINISHING_STAGES[wordKind(base)].has(stage) || !attemptStageCount(draws, stage, chosen)) continue;
      counts.words++;
      expect(untraced(generate({ seed, morphology }, stage, attempt => attempt !== chosen)), `seed ${seed}`)
        .toEqual(untraced(base));
      const shifted = generate({ seed, morphology }, stage, attempt => attempt === chosen);
      if (JSON.stringify(untraced(shifted)) !== JSON.stringify(untraced(base))) counts.changed++;
      // A fallback can select an attempt before the last one run.
      if (chosen !== base.trace!.selection!.attemptsExecuted - 1) counts.notLast++;
    }
    expect(counts.words, `words whose selected later attempt draws from ${stage}`).toBe(words);
    expect(counts.changed, "words that shifting the selected attempt's stream changes").toBeGreaterThanOrEqual(changed);
    expect(counts.notLast, "words whose selected attempt is not the last one run").toBeGreaterThanOrEqual(notLast);
  });
});
