/**
 * Golden outputs for the current and previous English root engines.
 *
 * `src/core/golden-output.test.ts` compares a fresh capture with its committed
 * fixture; `npm run golden:update` rewrites both fixtures. Any change to how a
 * stage draws, to the stream derivation or to weighting is expected to change
 * it: review the diff and regenerate deliberately.
 *
 * Each case also records each stage's draws on every word's first root attempt,
 * which always runs, in the order `./stage-run-order.ts`
 * records for its kind of word. A change to one stage therefore leaves the
 * counts of every stage that runs before it unchanged (`stagesBefore`), and a
 * count that moves in an earlier stage means a draw moved to the wrong stream.
 * Totals over all attempts cannot show this: any change that alters output
 * changes which attempts run, and so every stage's total. The finishing stages
 * (`FINISHING_STAGES`) draw on the first attempt only when it is selected, so
 * their counts also move with selection.
 *
 * Not part of the published build (excluded in tsconfig.json).
 */
import { createGenerator, createSeededRng, englishConfig, type WordGenerator } from "../index.js";
import { ATTEMPT_STAGES, WORD_STAGES, type Stage } from "../core/stage-streams.js";
import type { GenerationMode } from "../types.js";
import { attemptStageCount, stageCount, withStageDraws } from "./stage-stream-probe.js";

export const GOLDEN_ENGINES = [
  { id: "legacy-weighted", fixture: new URL("../core/golden-output.json", import.meta.url) },
  { id: "joint-rime-onset", fixture: new URL("../core/golden-output.joint-rime-onset.json", import.meta.url) },
] as const;
export const GOLDEN_UPDATE_COMMAND = "npm run golden:update";
export const GOLDEN_WORDS_PER_CASE = 40;

export interface GoldenCase {
  name: string;
  seed: number;
  mode: GenerationMode;
  morphology: boolean;
}

export const GOLDEN_CASES: readonly GoldenCase[] = [
  { name: "text, morphology", seed: 1, mode: "text", morphology: true },
  { name: "text, bare", seed: 2, mode: "text", morphology: false },
  { name: "lexicon, morphology", seed: 3, mode: "lexicon", morphology: true },
  { name: "lexicon, bare", seed: 4, mode: "lexicon", morphology: false },
];

export interface GoldenWord {
  clean: string;
  hyphenated: string;
  pronunciation: string;
}

export interface GoldenCaseOutput extends GoldenCase {
  /** Draws of each stage over the case's words: word stages, and attempt stages on the first attempt. */
  stageDraws: Partial<Record<Stage, number>>;
  words: GoldenWord[];
}

export interface GoldenOutput {
  regenerate: string;
  wordsPerCase: number;
  cases: GoldenCaseOutput[];
}

function captureCase(golden: GoldenCase, generateWord: WordGenerator["generateWord"]): GoldenCaseOutput {
  const rand = createSeededRng(golden.seed);
  const { value, draws } = withStageDraws(() => Array.from({ length: GOLDEN_WORDS_PER_CASE }, () =>
    generateWord({ rand, mode: golden.mode, morphology: golden.morphology })));
  const stageDraws: Partial<Record<Stage, number>> = {};
  const counts: Array<[Stage, number]> = [
    ...WORD_STAGES.map((stage): [Stage, number] => [stage, stageCount(draws, stage)]),
    ...ATTEMPT_STAGES.map((stage): [Stage, number] => [stage, attemptStageCount(draws, stage, 0)]),
  ];
  for (const [stage, count] of counts) if (count > 0) stageDraws[stage] = count;
  const words = value.map(({ written, pronunciation }) => ({ clean: written.clean, hyphenated: written.hyphenated, pronunciation }));
  return { ...golden, stageDraws, words };
}

export function captureGoldenOutput(rootEngine: (typeof GOLDEN_ENGINES)[number]["id"]): GoldenOutput {
  const { generateWord } = createGenerator({ ...englishConfig, rootEngine });
  const cases = GOLDEN_CASES.map(golden => captureCase(golden, generateWord));
  return { regenerate: GOLDEN_UPDATE_COMMAND, wordsPerCase: GOLDEN_WORDS_PER_CASE, cases };
}

/** JSON with one word per line, so fixture diffs read word by word. */
export function serializeGoldenOutput(output: GoldenOutput): string {
  const cases = output.cases.map(({ words, ...golden }) => {
    const header = JSON.stringify(golden).slice(1, -1);
    const lines = words.map(word => `        ${JSON.stringify(word)}`).join(",\n");
    return `    {${header},\n      "words": [\n${lines}\n      ]\n    }`;
  });
  return `{\n  "regenerate": ${JSON.stringify(output.regenerate)},\n  "wordsPerCase": ${output.wordsPerCase},\n  "cases": [\n${cases.join(",\n")}\n  ]\n}\n`;
}
