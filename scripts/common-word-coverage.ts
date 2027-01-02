/**
 * Counts how often the generator makes each of the 100 common words that the demo's race looks for.
 *
 *   npm run analyze:common-words -- [--seed 85] [--min-count 2000000] [--max-count 10000000] [--morphology true]
 *
 * Draws the minimum, and then goes on to the maximum while a word is missing.
 * Writes memory/common-word-coverage.json and memory/common-word-coverage.md.
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createSeededRng } from "../src/index.js";
import { createWordPool } from "../src/parallel.js";
import { isMain, wholeNumber } from "./lib/cli.js";
import { loadCommonWordsFromDemoWorker } from "./lib/common-word-coverage-core.mjs";
import { saveReport, table } from "./lib/report.js";

const WORDS_PER_CALL = 50_000;

interface Target { word: string; hits: number; firstDraw: number | null }

/** `drawWords` continues one stream of words, so the counts do not depend on how many it is asked for at once. */
export async function countCommonWords(
  words: readonly string[],
  { minCount, maxCount }: { minCount: number; maxCount: number },
  drawWords: (count: number) => Promise<string[]>,
) {
  const targets = new Map(words.map((word): [string, Target] => [word, { word, hits: 0, firstDraw: null }]));
  let missing = targets.size;
  let draws = 0;
  const done = () => draws >= maxCount || (draws >= minCount && missing === 0);
  while (!done()) {
    for (const word of await drawWords(Math.min(WORDS_PER_CALL, maxCount - draws))) {
      if (done()) break;
      draws++;
      const target = targets.get(word.toLowerCase());
      if (!target) continue;
      if (target.hits++ === 0) missing--;
      target.firstDraw ??= draws;
    }
  }
  return { draws, targets: [...targets.values()] };
}

async function main() {
  const { values } = parseArgs({
    options: {
      seed: { type: "string", default: "85" },
      "min-count": { type: "string", default: "2000000" },
      "max-count": { type: "string", default: "10000000" },
      morphology: { type: "string", default: "true" },
    },
  });
  const seed = Number(values.seed);
  const morphology = values.morphology === "true";
  const limits = {
    minCount: wholeNumber(values["min-count"], "--min-count"),
    maxCount: wholeNumber(values["max-count"], "--max-count"),
  };
  const worker = readFileSync(new URL("../demo/commonWordsWorker.js", import.meta.url), "utf8");
  const pool = createWordPool({ unref: true });
  const rand = createSeededRng(seed);
  const { draws, targets } = await countCommonWords(loadCommonWordsFromDemoWorker(worker), limits, count =>
    pool.generateStrings(count, { rand, morphology }));
  const missing = targets.filter(({ hits }) => hits === 0).map(({ word }) => word);
  const summary = [
    `- Draws: ${draws.toLocaleString()} (seed ${seed}, morphology ${morphology})`,
    `- Found: ${targets.length - missing.length} of ${targets.length}`,
    `- Missing: ${missing.join(", ") || "none"}`,
  ];
  console.log(summary.join("\n"));
  saveReport("common-word-coverage", { config: { seed, morphology, ...limits }, draws, missing, targets }, [
    "# Common Word Coverage", "", ...summary, "",
    ...table(["Word", "Hits", "First draw"], targets.map(({ word, hits, firstDraw }) => [word, hits, firstDraw ?? "-"])),
  ]);
}

if (isMain(import.meta.url)) await main();
