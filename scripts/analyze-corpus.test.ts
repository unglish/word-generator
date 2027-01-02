import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { computePhonemeQualityMetrics } from "../src/core/phoneme-quality.js";
import { createSeededRng, generateWord } from "../src/index.js";
import type { Word } from "../src/types.js";
import { ANALYSES, compare, lettersInRuns, replay } from "./analyze-corpus.js";
import { parseSeeds, wholeNumber } from "./lib/cli.js";

it("the ordinary spelling targets count every run of letters in the KenLM vocabulary", () => {
  const directory = "data/cmu/ordinary";
  const words = readFileSync(`${directory}/spellings.txt`, "utf8").trimEnd().split("\n");
  expect(words).toHaveLength(45904);
  expect(words).toEqual([...new Set(words)].sort());
  for (const [i, file] of ["letters", "bigrams", "trigrams"].entries()) {
    const counts: Record<string, number> = {};
    for (const run of words.flatMap(word => lettersInRuns(word, i + 1))) counts[run] = (counts[run] ?? 0) + 1;
    expect(counts).toEqual(JSON.parse(readFileSync(`${directory}/${file}.json`, "utf8")));
  }
});

it("refuses duplicate, aliased or invalid seeds and fractional sample sizes", () => {
  expect(parseSeeds("0,42,4294967295")).toEqual([0, 42, 4294967295]);
  for (const text of ["", "42,42", "42,042", "42,", "-1", "1.5", "4294967296", "NaN", "Infinity"]) {
    expect(() => parseSeeds(text), text).toThrow();
  }
  for (const text of ["0", "-1", "0.5", "NaN", "Infinity"]) expect(() => wholeNumber(text, "--count"), text).toThrow();
});

it("replays any word of a seed's stream with its full trace", () => {
  const rand = createSeededRng(42);
  const stream = Array.from({ length: 25 }, () => generateWord({ rand, morphology: false }));
  for (const drawIndex of [0, 3, 21]) {
    const { trace, ...word } = replay({ seed: 42, drawIndex }, false);
    expect(word).toEqual(stream[drawIndex]);
    expect(trace?.stages.length).toBeGreaterThan(0);
  }
});

describe("the comparison with the reference", () => {
  it("scores phonemes as the core gate does, and ranks one that is never generated", () => {
    const counts = { a: 60, b: 39 };
    const reference = { a: 60, b: 39, c: 1 };
    const { topOverRepresented, topUnderRepresented, topAbsoluteGap, generatedOnlyPhonemes, ...scores } =
      computePhonemeQualityMetrics(counts, reference, 0.5);
    const result = compare(counts, { ...ANALYSES.phonemes, reference });
    expect(result).toMatchObject(scores);
    for (const [ranking, expected] of [
      [result.topOverRepresented, topOverRepresented],
      [result.topUnderRepresented, topUnderRepresented],
      [result.topAbsoluteGap, topAbsoluteGap],
    ] as const) {
      expect(ranking.map(({ unit, ratio }) => [unit, ratio]))
        .toEqual(expected.map(({ phoneme, ratio }) => [phoneme, ratio]));
    }
    expect(generatedOnlyPhonemes).toEqual([]);
    expect(result.topUnderRepresented[0].unit).toBe("c");
    expect(result.jensenShannonBits).toBeGreaterThan(0);
  });

  it("includes missing and generated-only trigrams in the gaps", () => {
    const cutoffPct = { over: 0, under: 0.01, gap: 0 };
    const result = compare({ aaa: 60, bbb: 39, zzz: 20 }, { reference: { aaa: 60, bbb: 39, ccc: 1 }, cutoffPct });
    expect(result.topUnderRepresented[0].unit).toBe("ccc");
    expect(result.topAbsoluteGap).toContainEqual(expect.objectContaining({ unit: "zzz", ratio: null }));
    expect(result.topAbsoluteGap).toContainEqual(expect.objectContaining({ unit: "ccc", generatedPct: 0 }));
    expect(result.missingReferenceMassPct).toBeCloseTo(1);
    expect(result.nonReferenceMassPct).toBeGreaterThan(0);
    const empty = compare({}, { reference: { aaa: 1 }, cutoffPct });
    expect(empty.jensenShannonBits).toBeNull();
    expect(empty.topUnderRepresented[0].ratio).toBe(0);
  });
});

it.each(["phonemes", "trigrams"] as const)("the %s command saves its sample size, and a traced word for each outlier", kind => {
  const output = `diagnostics-test-${process.pid}-${kind}`;
  try {
    const options = ["--seeds", "42,123", "--count-per-seed", "3", "--output", output];
    execFileSync(process.execPath, ["--import", "tsx", "scripts/analyze-corpus.ts", kind, ...options], { stdio: "pipe" });
    const report: { config: object; traceWitnesses: Record<string, { word: Word }> } =
      JSON.parse(readFileSync(`memory/${output}.json`, "utf8"));
    expect(report.config).toMatchObject({ totalWords: 6, sampling: "continuous-seeded-stream-v1" });
    expect(readFileSync(`memory/${output}.md`, "utf8")).toMatch(/Analysis — 6 words/);
    const witnesses = Object.entries(report.traceWitnesses);
    expect(witnesses.length).toBeGreaterThan(0);
    const { read, normalize } = ANALYSES[kind];
    for (const [unit, { word }] of witnesses) {
      expect(word.trace?.stages.length).toBeGreaterThan(0);
      expect(read(word).map(normalize)).toContain(unit);
    }
  } finally {
    for (const suffix of ["json", "md"]) rmSync(`memory/${output}.${suffix}`, { force: true });
  }
});
