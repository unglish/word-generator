/**
 * Proposes limits for the phoneme gate from how much its measurements vary between seeds.
 *
 *   npm run calibrate:phonemes -- [--stage roots|finished] [--count 30 | --seeds 42,7,...] [--k 3] [--jobs 8]
 *     [--root-engine joint-rime-onset] [--generator-root /path/to/another/checkout] [--output file.json]
 *
 * Makes the same measurement as `src/core/phoneme-quality.test.ts` on each seed. A limit is the worst value seen,
 * widened by k sample standard deviations. A seed with a sound that English lacks, or without one that it has,
 * ends the run without proposals, because covering the inventory is a requirement and not a matter of spread.
 */
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import ordinaryLengths from "../data/cmu/ordinary/lengths.json";
import ordinaryPhonemes from "../data/cmu/ordinary/phonemes.json";
import normalization from "../data/cmu/phoneme-normalization.json";
import stageReferences from "../evaluation/corpus/stage-references.json";
import { checkoutOptions, loadGenerator, withRootEngine } from "../evaluation/quality/generator-checkout.js";
import thresholds from "../src/config/phoneme-thresholds.json";
import { countNormalizedPhonemes } from "../src/core/phoneme-normalization.js";
import { computePhonemeQualityMetrics, type PhonemeComparisonRow } from "../src/core/phoneme-quality.js";
import { lengthTotalVariationPct, meanSyllableGap } from "../src/core/stage-quality.js";
import type { Word } from "../src/types.js";
import { createSeededRng } from "../src/utils/random.js";
import { isMain, parseSeeds, wholeNumber } from "./lib/cli.js";
import { table } from "./lib/report.js";

type Stage = "roots" | "finished";

/** The gate's limits, and the decimals that each is rounded to. */
const DECIMALS = {
  maxTotalVariationPct: 2,
  maxOverRepresentation: 3,
  minRepresentation: 3,
  maxAbsoluteGapPct: 3,
  maxGeneratedOnlyMassPct: 0,
  maxCmuOnlyKeyCount: 0,
  maxRootFinalCodaTV: 2,
  maxFinishedSyllableTV: 2,
  maxFinishedMeanSyllableGap: 4,
};
type Limit = keyof typeof DECIMALS;

export interface SeedResult {
  seed: number;
  /** Generated sounds that normalization rejects. */
  rejected: number;
  /** What each limit of the stage is compared with. */
  measured: Partial<Record<Limit, number>>;
  /** Only reported. */
  sharedPearsonR: number;
  phonemes: PhonemeComparisonRow[];
}

async function measureSeed(seed: number, stage: Stage, generatorRoot: string, rootEngine?: string): Promise<SeedResult> {
  const api = await loadGenerator(generatorRoot);
  const generator = rootEngine ? api.createGenerator?.(withRootEngine(api.englishConfig, rootEngine)) : api;
  if (!generator) throw new Error(`The generator in ${generatorRoot} cannot select a root engine.`);
  const options = checkoutOptions(api, { rand: createSeededRng(seed), morphology: stage === "finished" });
  const syllables: Record<string, number> = {};
  const finalCodas: Record<string, number> = {};
  // One word at a time, because all of them would not fit in memory. They are those of `generateWords(n, { seed })`.
  function* words(): Generator<Word> {
    for (let i = 0; i < thresholds.sampleSize; i++) {
      const word = generator!.generateWord(options);
      const { length } = word.syllables;
      const coda = word.syllables[length - 1].coda.length;
      syllables[length] = (syllables[length] ?? 0) + 1;
      finalCodas[coda] = (finalCodas[coda] ?? 0) + 1;
      yield word;
    }
  }
  const { counts, losses } = countNormalizedPhonemes(words(), normalization);
  const { roots } = stageReferences;
  const reference = { roots: roots.phonemes, finished: ordinaryPhonemes }[stage];
  const metrics = computePhonemeQualityMetrics(counts, reference, thresholds.minCommonBaselinePct);
  return {
    seed,
    rejected: Object.values(losses).reduce((a, b) => a + b, 0),
    measured: {
      maxTotalVariationPct: metrics.totalVariationPct,
      maxOverRepresentation: metrics.topOverRepresented[0].ratio,
      minRepresentation: metrics.topUnderRepresented[0].ratio,
      maxAbsoluteGapPct: metrics.topAbsoluteGap[0].absGapPct,
      maxGeneratedOnlyMassPct: metrics.nonCmuMassPct,
      maxCmuOnlyKeyCount: metrics.cmuOnlyKeyCount,
      ...stage === "roots"
        ? { maxRootFinalCodaTV: lengthTotalVariationPct(finalCodas, roots.finalCodaLengths) }
        : {
          maxFinishedSyllableTV: lengthTotalVariationPct(syllables, ordinaryLengths.syllables),
          maxFinishedMeanSyllableGap: meanSyllableGap(syllables, ordinaryLengths.syllables),
        },
    },
    sharedPearsonR: metrics.sharedPearsonR,
    phonemes: metrics.topOverRepresented,
  };
}

/** Rounds away from the observed values. The tiny step absorbs binary fractions such as 0.30000000000000004. */
function roundOutward(value: number, limit: Limit): number {
  const scale = 10 ** DECIMALS[limit];
  const steps = limit.startsWith("min") ? Math.floor(value * scale + 1e-9) : Math.ceil(value * scale - 1e-9);
  return steps / scale + 0; // Never -0.
}

export function proposeLimits(results: SeedResult[], k: number) {
  const violations = results.flatMap(({ seed, rejected, measured }) => [
    rejected && `seed ${seed}: ${rejected} rejected phoneme tokens`,
    measured.maxGeneratedOnlyMassPct && `seed ${seed}: non-CMU generated mass ${measured.maxGeneratedOnlyMassPct}% (required: 0%)`,
    measured.maxCmuOnlyKeyCount && `seed ${seed}: ${measured.maxCmuOnlyKeyCount} missing CMU phonemes (required: 0)`,
  ].filter(Boolean));
  if (violations.length) throw new Error(`Cannot calibrate phoneme limits: coverage requirements failed.\n${violations.join("\n")}`);

  const limits = Object.keys(DECIMALS) as Limit[];
  return limits.flatMap(limit => {
    const values = results.flatMap(({ measured }) => measured[limit] ?? []);
    if (!values.length) return []; // A limit of the other stage.
    const [min, max] = [Math.min(...values), Math.max(...values)];
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1));
    return [{ limit, min, max, mean, sd, proposed: roundOutward(limit.startsWith("min") ? min - k * sd : max + k * sd, limit) }];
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
      const args = [...process.execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2), "--worker-seed", String(seed)];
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
      "root-engine": { type: "string" },
      seeds: { type: "string" },
      count: { type: "string", default: "30" },
      k: { type: "string", default: "3" },
      jobs: { type: "string", default: String(Math.max(1, availableParallelism() - 2)) },
      output: { type: "string" },
      "worker-seed": { type: "string" },
    },
  });
  const { stage, output, "root-engine": rootEngine, "worker-seed": workerSeed } = values;
  if (stage !== "roots" && stage !== "finished") throw new Error("--stage must be roots or finished.");
  if (workerSeed) {
    const result = await measureSeed(Number(workerSeed), stage, resolve(values["generator-root"]), rootEngine);
    process.stdout.write(JSON.stringify(result));
    return;
  }

  const seeds = values.seeds ? parseSeeds(values.seeds) : evenlySpacedSeeds(wholeNumber(values.count, "--count"));
  if (seeds.length < 2) throw new Error("Need at least two seeds to measure spread.");
  const overlapping = overlappingSeeds(seeds);
  if (overlapping.length) throw new Error(`These seeds run into the random numbers of another: ${overlapping.join(", ")}`);
  const k = Number(values.k);
  if (!(k >= 0)) throw new Error("--k must be a non-negative number.");

  console.error(`Measuring ${seeds.length} seeds × ${thresholds.sampleSize} words (${stage})`);
  const results = await measureInProcesses(seeds, wholeNumber(values.jobs, "--jobs"));
  const proposals = proposeLimits(results, k);
  const columns = ["Seed", "Total variation %", "Pearson r (report-only)", "Worst over", "Worst under", "Worst abs gap %"];
  console.log(table(columns, results.map(({ seed, measured, sharedPearsonR, phonemes }) => {
    // Sorted from the most to the least over-represented.
    const [over, under] = [phonemes[0], phonemes[phonemes.length - 1]];
    const gap = phonemes.reduce((a, b) => b.absGapPct > a.absGapPct ? b : a);
    return [
      seed, String(measured.maxTotalVariationPct?.toFixed(4)), sharedPearsonR.toFixed(5), `/${over.phoneme}/ ${over.ratio.toFixed(4)}`,
      `/${under.phoneme}/ ${under.ratio.toFixed(4)}`, `/${gap.phoneme}/ ${gap.absGapPct.toFixed(4)}`,
    ];
  })).join("\n"));
  const current: Partial<Record<Limit, number>> = { ...thresholds, ...thresholds[stage] };
  console.log(`\nProposed limits (k = ${k}: max + k·SD, or min − k·SD, rounded outward)\n`);
  console.log(table(["Limit", "Min", "Max", "Mean", "SD", "Current", "Proposed"], proposals.map(({ limit, min, max, mean, sd, proposed }) =>
    [limit, ...[min, max, mean, sd].map(value => value.toFixed(5)), current[limit] ?? "", proposed])).join("\n"));
  if (output) writeFileSync(output, `${JSON.stringify({ stage, rootEngine, sampleSize: thresholds.sampleSize, k, results, proposals }, null, 2)}\n`);
}

if (isMain(import.meta.url)) await main();
