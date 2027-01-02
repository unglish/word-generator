import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { countCommonWords } from "./common-word-coverage.js";
import { loadCommonWordsFromDemoWorker } from "./lib/common-word-coverage-core.mjs";

describe("common word coverage", () => {
  const run = async (minCount: number, maxCount: number) => {
    const stream = ["the", "blick", "The", "and"];
    return countCommonWords(["the", "and"], { minCount, maxCount }, async count =>
      Array.from({ length: Math.min(count, 2) }, () => stream.shift() ?? "wug"));
  };

  it("draws at least the minimum, then stops at the last target found or at the maximum", async () => {
    expect((await run(1, 9)).draws).toBe(4);
    expect((await run(6, 9)).draws).toBe(6);
    expect((await run(1, 3)).draws).toBe(3);
  });

  it("counts the hits of each word and remembers the first", async () => {
    expect((await run(1, 3)).targets).toEqual([
      { word: "the", hits: 2, firstDraw: 1 },
      { word: "and", hits: 0, firstDraw: null },
    ]);
  });

  it("reads 100 different words from the demo's worker", () => {
    const worker = readFileSync(new URL("../demo/commonWordsWorker.js", import.meta.url), "utf8");
    expect(new Set(loadCommonWordsFromDemoWorker(worker)).size).toBe(100);
  });
});
