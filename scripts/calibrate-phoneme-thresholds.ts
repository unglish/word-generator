/**
 * Proposes limits for the phoneme gate from how much its measurements vary between seeds.
 *
 *   npm run calibrate:phonemes -- [--stage roots|finished] [--count 30 | --seeds 42,7,...] [--k 3] [--jobs 8]
 *     [--generator-root /path/to/another/checkout] [--output file.json]
 *
 * Makes the same measurement as `src/core/phoneme-quality.test.ts` on each seed. A limit is the worst value seen,
 * widened by k sample standard deviations. A seed with a sound that English lacks, or without one that it has,
 * ends the run without proposals, because covering the inventory is a requirement and not a matter of spread.
 */
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { parseArgs, promisify } from "node:util";
import ordinaryLengths from "../data/cmu/ordinary/lengths.json";
import ordinaryPhonemes from "../data/cmu/ordinary/phonemes.json";
import stageReferences from "../evaluation/corpus/stage-references.json";
import { checkoutOptions, loadGenerator } from "../evaluation/quality/generator-checkout.js";
import thresholds from "../src/config/phoneme-thresholds.json";
import { compareUnits, meanKey, sumOf, totalVariationPct } from "../src/core/phoneme-quality.js";
import { createSeededRng } from "../src/utils/random.js";
import { ANALYSES, compare } from "./analyze-corpus.js";
import { isMain, parseSeeds, wholeNumber } from "./lib/cli.js";
import { table } from "./lib/report.js";

type Stage = "roots" | "finished";

/** The gate's limits, and the decimals that each is rounded to. */
const LIMITS = [
  ["maxTotalVariationPct", 2],
  ["maxOverRepresentation", 3],
  ["minRepresentation", 3],
  ["maxAbsoluteGapPct", 3],
  ["maxGeneratedOnlyMassPct", 0],
  ["maxCmuOnlyKeyCount", 0],
  ["maxRootFinalCodaTV", 2],
  ["maxFinishedSyllableTV", 2],
  ["maxFinishedMeanSyllableGap", 4],
] as const;
type Limit = (typeof LIMITS)[number][0];

export interface SeedResult {
  seed: number;
  /** What each limit of the stage is compared with. */
  measured: Partial<Record<Limit, number>>;
  /** Only reported. */
  sharedPearsonR: number;
  /** The common sounds furthest from their share. */
  worst: Record<"over" | "under" | "gap", ReturnType<typeof compare>["units"][number]>;
}

async function measureSeed(seed: number, stage: Stage, generatorRoot: string): Promise<SeedResult> {
  const api = await loadGenerator(generatorRoot);
  const options = checkoutOptions(api, { rand: createSeededRng(seed), morphology: stage === "finished" });
  const sounds: Record<string, number> = {};
  const syllables: Record<string, number> = {};
  const finalCodas: Record<string, number> = {};
  const add = (counts: Record<string, number>, key: string | number) => { counts[key] = (counts[key] ?? 0) + 1; };
  // One word at a time, because all of them would not fit in memory. They are those of `generateWords(n, { seed })`.
  for (let i = 0; i < thresholds.sampleSize; i++) {
    const word = api.generateWord(options);
    const { length } = word.syllables;
    add(syllables, length);
    add(finalCodas, word.syllables[length - 1].coda.length);
    for (const sound of ANALYSES.phonemes.read(word)) add(sounds, sound);
  }
  const { roots } = stageReferences;
  const cutoff = thresholds.minCommonBaselinePct;
  const result = compare(sounds, {
    reference: { roots: roots.phonemes, finished: ordinaryPhonemes }[stage],
    cutoffPct: { over: cutoff, under: cutoff, gap: cutoff },
  });
  const worst = { over: result.topOverRepresented[0], under: result.topUnderRepresented[0], gap: result.topAbsoluteGap[0] };
  const lengthGap = (counts: Record<string, number>, reference: Record<string, number>) =>
    totalVariationPct(compareUnits(counts, reference));
  return {
    seed,
    measured: {
      maxTotalVariationPct: result.totalVariationPct,
      maxOverRepresentation: worst.over.ratio ?? Infinity,
      minRepresentation: worst.under.ratio ?? Infinity,
      maxAbsoluteGapPct: Math.abs(worst.gap.gapPct),
      maxGeneratedOnlyMassPct: result.extraPct,
      maxCmuOnlyKeyCount: result.missing.length,
      ...stage === "roots"
        ? { maxRootFinalCodaTV: lengthGap(finalCodas, roots.finalCodaLengths) }
        : {
          maxFinishedSyllableTV: lengthGap(syllables, ordinaryLengths.syllables),
          maxFinishedMeanSyllableGap: Math.abs(meanKey(syllables) - meanKey(ordinaryLengths.syllables)),
        },
    },
    sharedPearsonR: result.sharedPearsonR,
    worst,
  };
}

export function proposeLimits(results: SeedResult[], k: number) {
  const violations = results.flatMap(({ seed, measured }) => {
    const { maxGeneratedOnlyMassPct: extraMass, maxCmuOnlyKeyCount: missing } = measured;
    return [
      extraMass && `seed ${seed}: non-CMU generated mass ${extraMass}% (required: 0%)`,
      missing && `seed ${seed}: ${missing} missing CMU phonemes (required: 0)`,
    ].filter(Boolean);
  });
  if (violations.length) {
    throw new Error(`Cannot calibrate phoneme limits: coverage requirements failed.\n${violations.join("\n")}`);
  }

  return LIMITS.flatMap(([limit, decimals]) => {
    const values = results.flatMap(({ measured }) => measured[limit] ?? []);
    if (!values.length) return []; // A limit of the other stage.
    const [min, max] = [Math.min(...values), Math.max(...values)];
    const mean = sumOf(values) / values.length;
    const sd = Math.sqrt(sumOf(values.map(value => (value - mean) ** 2)) / (values.length - 1));
    // Rounds away from the observed values. The tiny step absorbs binary fractions such as 0.30000000000000004.
    const scale = 10 ** decimals;
    const steps = limit === "minRepresentation"
      ? Math.floor((min - k * sd) * scale + 1e-9)
      : Math.ceil((max + k * sd) * scale - 1e-9);
    return [{ limit, min, max, mean, sd, proposed: steps / scale + 0 }]; // Never -0.
  });
}

/** Mulberry32 adds this to its state for each number, so all seeds are places on one cycle of 2^32 states. */
const INCREMENT = 0x6d2b79f5;
/** Multiplying by this undoes multiplying by INCREMENT. */
const INVERSE = 0xdc58aa5d;
const CYCLE = 2 ** 32;
/** The generator takes two numbers from its caller for each word. */
const DRAWS_PER_RUN = 2 * thresholds.sampleSize;

/** The gate's own seed, and others whose streams start evenly spaced around the cycle from there. */
export function evenlySpacedSeeds(count: number): number[] {
  const step = Math.floor(CYCLE / count);
  return Array.from({ length: count }, (_, i) => (thresholds.seed + Math.imul(i * step, INCREMENT)) >>> 0);
}

/** Seeds whose run goes on into the start of another seed's run. */
export function overlappingSeeds(seeds: number[]): number[] {
  const place = (seed: number) => Math.imul(seed, INVERSE) >>> 0;
  return seeds.filter(a => seeds.some(b => a !== b && (place(b) - place(a) + CYCLE) % CYCLE < DRAWS_PER_RUN));
}

/** Measures each seed in a process of its own, `jobs` at a time. */
async function measureInProcesses(seeds: number[], jobs: number): Promise<SeedResult[]> {
  const run = promisify(execFile);
  const results: SeedResult[] = [];
  const waiting = [...seeds.entries()];
  const work = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [i, seed] = next;
      const args = [...process.execArgv, import.meta.filename, ...process.argv.slice(2), "--worker-seed", String(seed)];
      results[i] = JSON.parse((await run(process.execPath, args)).stdout);
      console.error(`  seed ${seed} done`);
    }
  };
  await Promise.all(Array.from({ length: jobs }, work));
  return results;
}

async function main() {
  const { values } = parseArgs({
    options: {
      stage: { type: "string", default: "roots" },
      "generator-root": { type: "string", default: resolve(import.meta.dirname, "..") },
      seeds: { type: "string" },
      count: { type: "string", default: "30" },
      k: { type: "string", default: "3" },
      jobs: { type: "string", default: String(Math.max(1, availableParallelism() - 2)) },
      output: { type: "string" },
      "worker-seed": { type: "string" },
    },
  });
  const { stage, output, "worker-seed": workerSeed } = values;
  if (stage !== "roots" && stage !== "finished") throw new Error("--stage must be roots or finished.");
  if (workerSeed) {
    const result = await measureSeed(Number(workerSeed), stage, resolve(values["generator-root"]));
    process.stdout.write(JSON.stringify(result));
    return;
  }

  const seeds = values.seeds ? parseSeeds(values.seeds) : evenlySpacedSeeds(wholeNumber(values.count, "--count"));
  if (seeds.length < 2) throw new Error("Need at least two seeds to measure spread.");
  const overlapping = overlappingSeeds(seeds);
  if (overlapping.length) {
    throw new Error(`These seeds run into the random numbers of another: ${overlapping.join(", ")}`);
  }
  const k = Number(values.k);
  if (!(k >= 0)) throw new Error("--k must be a non-negative number.");

  console.error(`Measuring ${seeds.length} seeds × ${thresholds.sampleSize} words (${stage})`);
  const results = await measureInProcesses(seeds, wholeNumber(values.jobs, "--jobs"));
  const proposals = proposeLimits(results, k);
  const columns = ["Seed", "Total variation %", "Pearson r (report-only)", "Worst over", "Worst under", "Worst gap %"];
  console.log(table(columns, results.map(({ seed, measured, sharedPearsonR, worst: { over, under, gap } }) => [
    seed,
    String(measured.maxTotalVariationPct?.toFixed(4)),
    sharedPearsonR.toFixed(5),
    `/${over.unit}/ ${measured.maxOverRepresentation?.toFixed(4)}`,
    `/${under.unit}/ ${measured.minRepresentation?.toFixed(4)}`,
    `/${gap.unit}/ ${measured.maxAbsoluteGapPct?.toFixed(4)}`,
  ])).join("\n"));
  const current: Partial<Record<Limit, number>> = { ...thresholds, ...thresholds[stage] };
  console.log(`\nProposed limits (k = ${k}: max + k·SD, or min − k·SD, rounded outward)\n`);
  console.log(table(
    ["Limit", "Min", "Max", "Mean", "SD", "Current", "Proposed"],
    proposals.map(({ limit, min, max, mean, sd, proposed }) =>
      [limit, ...[min, max, mean, sd].map(value => value.toFixed(5)), current[limit] ?? "", proposed]),
  ).join("\n"));
  const report = { stage, sampleSize: thresholds.sampleSize, k, results, proposals };
  if (output) writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
}

if (isMain(import.meta.url)) await main();
