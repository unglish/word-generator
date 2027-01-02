/**
 * Compares the sounds or the letter trigrams of many generated words with ordinary English.
 *
 *   npm run analyze:phonemes -- [--count-per-seed 400000] [--seeds 42,123] [--morphology true] [--output name]
 *   npm run analyze:trigrams -- (the same options)
 *
 * Writes memory/<output>.json and memory/<output>.md. The defaults make 2,000,000 words without affixes.
 */
import { parseArgs } from "node:util";
import normalization from "../data/cmu/phoneme-normalization.json";
import ordinaryPhonemes from "../data/cmu/ordinary/phonemes.json";
import ordinaryTrigrams from "../data/cmu/ordinary/trigrams.json";
import { compareUnits, measureUnits, pearson, plainSound } from "../src/core/phoneme-quality.js";
import { createSeededRng, generateWord } from "../src/index.js";
import { createWordPool } from "../src/parallel.js";
import type { Word } from "../src/types.js";
import { isMain, parseSeeds, wholeNumber } from "./lib/cli.js";
import { saveReport, table } from "./lib/report.js";

type Counts = Record<string, number>;

interface Analysis {
  title: string;
  reference: Counts;
  /** Each ranking leaves out units with a smaller share of the reference, in percent. */
  cutoffPct: { over: number; under: number; gap: number };
  /** The units of a word, as the reference names them. */
  read(word: Word): string[];
}

export const ANALYSES = {
  phonemes: {
    title: "Phoneme",
    reference: ordinaryPhonemes,
    cutoffPct: { over: 0.5, under: 0.5, gap: 0.5 },
    read: word => word.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda])
      .map(({ sound }) => plainSound(sound, normalization.generatedAliases)),
  },
  trigrams: {
    title: "Trigram",
    reference: ordinaryTrigrams,
    cutoffPct: { over: 0.1, under: 0.05, gap: 0 },
    read: word => lettersInRuns(word.written.clean.toLowerCase(), 3),
  },
} satisfies Record<string, Analysis>;

export function lettersInRuns(word: string, length: number): string[] {
  return Array.from({ length: Math.max(0, word.length - length + 1) }, (_, i) => word.slice(i, i + length));
}

/** Words that one pool call makes. They are all in memory at once. */
const WORDS_PER_CALL = 20_000;
/** The generator takes two random numbers from its caller for each word. */
const DRAWS_PER_WORD = 2;

interface Place { seed: number; drawIndex: number }

/** One word of a seed's stream again, with its trace. */
export function replay({ seed, drawIndex }: Place, morphology: boolean): Word {
  const rand = createSeededRng(seed);
  for (let i = 0; i < drawIndex * DRAWS_PER_WORD; i++) rand();
  return generateWord({ rand, morphology, trace: true });
}

function add(counts: Counts, key: string): void {
  counts[key] = (counts[key] ?? 0) + 1;
}

/** How the shares of the generated units differ from those in the reference. */
export function compare(counts: Counts, { reference, cutoffPct }: Pick<Analysis, "reference" | "cutoffPct">) {
  const units = compareUnits(counts, reference).map(unit => {
    const { generatedPct, baselinePct } = unit;
    return { ...unit, ratio: baselinePct ? generatedPct / baselinePct : null, gapPct: generatedPct - baselinePct };
  });
  const shared = units.filter(({ generatedPct, baselinePct }) => generatedPct && baselinePct);
  type Unit = (typeof units)[number];
  const top = (cutoff: number, score: (unit: Unit) => number) =>
    units.filter(unit => unit.baselinePct >= cutoff).sort((a, b) => score(b) - score(a)).slice(0, 25);
  return {
    ...measureUnits(units),
    /** Only reported: it mostly follows the common units, and does not see a difference in scale. */
    sharedPearsonR: pearson(shared.map(({ generatedPct }) => generatedPct), shared.map(({ baselinePct }) => baselinePct)),
    topOverRepresented: top(cutoffPct.over, ({ ratio }) => ratio ?? Infinity),
    topUnderRepresented: top(cutoffPct.under, ({ ratio }) => -(ratio ?? Infinity)),
    topAbsoluteGap: top(cutoffPct.gap, ({ gapPct }) => Math.abs(gapPct)),
    generatedOnly: units.filter(({ generatedPct, baselinePct }) => generatedPct && !baselinePct)
      .sort((a, b) => b.generatedPct - a.generatedPct).slice(0, 25),
    units,
  };
}

async function main() {
  const { values, positionals: [kind] } = parseArgs({
    allowPositionals: true,
    options: {
      seeds: { type: "string", default: "42,123,456,789,1337" },
      "count-per-seed": { type: "string", default: "400000" },
      morphology: { type: "string", default: "false" },
      output: { type: "string" },
    },
  });
  if (kind !== "phonemes" && kind !== "trigrams") throw new Error("Choose phonemes or trigrams.");
  const analysis: Analysis = ANALYSES[kind];
  const seeds = parseSeeds(values.seeds);
  const countPerSeed = wholeNumber(values["count-per-seed"], "--count-per-seed");
  const morphology = values.morphology === "true";

  const counts: Counts = {};
  const firstPlaces = new Map<string, Place>();
  const bySeed = [];
  const pool = createWordPool();
  for (const seed of seeds) {
    console.log(`Analyzing seed ${seed} (${countPerSeed.toLocaleString()} words)...`);
    const seedCounts: Counts = {};
    const rand = createSeededRng(seed);
    for (let start = 0; start < countPerSeed; start += WORDS_PER_CALL) {
      const words = await pool.generateWords(Math.min(WORDS_PER_CALL, countPerSeed - start), { rand, morphology });
      for (const [i, word] of words.entries()) {
        for (const unit of analysis.read(word)) {
          add(seedCounts, unit);
          add(counts, unit);
          if (!firstPlaces.has(unit)) firstPlaces.set(unit, { seed, drawIndex: start + i });
        }
      }
    }
    bySeed.push({ seed, metrics: { ...compare(seedCounts, analysis), units: undefined } });
  }
  await pool.close();

  const { units, ...aggregate } = compare(counts, analysis);
  const tables = {
    "Over-Represented": aggregate.topOverRepresented,
    "Under-Represented": aggregate.topUnderRepresented,
    "Absolute-Gap": aggregate.topAbsoluteGap,
  };
  const outliers = [...Object.values(tables).flat(), ...aggregate.generatedOnly].map(({ unit }) => unit);
  const traceWitnesses = Object.fromEntries([...new Set(outliers)].flatMap(unit => {
    const place = firstPlaces.get(unit);
    return place ? [[unit, { ...place, word: replay(place, morphology) }]] : [];
  }));
  const config = {
    sampling: "continuous-seeded-stream-v1", seeds, countPerSeed, totalWords: seeds.length * countPerSeed, morphology,
    cutoffPct: analysis.cutoffPct,
  };
  const generatedAt = new Date().toISOString();
  const report = { generatedAt, config, aggregate, bySeed, units, traceWitnesses };

  const { title } = analysis;
  const pct = (value: number) => `${value.toFixed(4)}%`;
  const ratio = (value: number | null) => value === null ? "no baseline" : `${value.toFixed(3)}x`;
  saveReport(values.output ?? `${title.toLowerCase()}-2m-analysis`, report, [
    `# ${title} Analysis — ${config.totalWords.toLocaleString()} words`,
    "", `Generated: ${generatedAt}`,
    "", "## Configuration", ...Object.entries(config).map(([name, value]) => `- ${name}: ${JSON.stringify(value)}`),
    "", "## Aggregate Metrics",
    ...Object.entries(aggregate)
      .flatMap(([name, value]) => typeof value === "number" ? [`- ${name}: ${value.toFixed(6)}`] : []),
    `- missing from the generated words: ${aggregate.missing.length}`,
    "", `## Generated-Only ${title}s`,
    ...table([title, "Generated"], aggregate.generatedOnly.map(row => [row.unit, pct(row.generatedPct)])),
    ...Object.entries(tables).flatMap(([name, rows]) => [
      "", `## Top ${name} ${title}s`,
      ...table([title, "Generated", "CMU", "Ratio", "Gap"], rows.slice(0, 15).map(row =>
        [row.unit, pct(row.generatedPct), pct(row.baselinePct), ratio(row.ratio), pct(row.gapPct)])),
    ]),
    "", "## Per-Seed Worsts",
    ...table(["Seed", "Over-Rep", "Ratio", "Under-Rep", "Ratio", "Generated-only"], bySeed.map(({ seed, metrics }) => {
      const [[over], [under]] = [metrics.topOverRepresented, metrics.topUnderRepresented];
      return [seed, over.unit, ratio(over.ratio), under.unit, ratio(under.ratio), pct(metrics.extraPct)];
    })),
  ]);
}

if (isMain(import.meta.url)) await main();
