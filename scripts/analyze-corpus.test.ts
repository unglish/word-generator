import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { describe, expect, it } from "vitest";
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
  const reference = { a: 60, b: 39, c: 1 };

  it("ranks the units furthest from their share, a missing one included", () => {
    const result = compare({ a: 60, b: 39 }, { ...ANALYSES.phonemes, reference });
    const ratios = (ranking: typeof result.units) => ranking.map(({ unit, ratio }) => [unit, ratio?.toFixed(4)]);
    expect(ratios(result.topOverRepresented)).toEqual([["a", "1.0101"], ["b", "1.0101"], ["c", "0.0000"]]);
    expect(ratios(result.topUnderRepresented)[0]).toEqual(["c", "0.0000"]);
    expect(ratios(result.topAbsoluteGap).map(([unit]) => unit)).toEqual(["c", "a", "b"]);
    expect(result).toMatchObject({ missing: ["c"], generatedOnly: [], extraPct: 0 });
    expect(result.sharedPearsonR).toBeCloseTo(1);
  });

  it("leaves units that the reference rarely has out of a ranking, but never one it lacks out of the gaps", () => {
    const counts = { a: 60, b: 39, extra: 20 };
    const result = compare(counts, { reference, cutoffPct: { over: 2, under: 0.01, gap: 0 } });
    expect(result.topOverRepresented.map(({ unit }) => unit)).toEqual(["a", "b"]);
    expect(result.topUnderRepresented[0].unit).toBe("c");
    expect(result.topAbsoluteGap).toContainEqual(expect.objectContaining({ unit: "extra", ratio: null }));
    expect(result.topAbsoluteGap).toContainEqual(expect.objectContaining({ unit: "c", generatedPct: 0 }));
    expect(result.generatedOnly.map(({ unit }) => unit)).toEqual(["extra"]);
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
    for (const [unit, { word }] of witnesses) {
      expect(word.trace?.stages.length).toBeGreaterThan(0);
      expect(ANALYSES[kind].read(word)).toContain(unit);
    }
  } finally {
    for (const suffix of ["json", "md"]) rmSync(`memory/${output}.${suffix}`, { force: true });
  }
});
