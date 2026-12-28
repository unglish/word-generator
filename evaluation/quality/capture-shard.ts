import { createWriteStream } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { checkoutOptions, withRootEngine, type loadGenerator } from "./generator-checkout.js";
import { classifyWord, METRIC_DEFINITIONS, wordStrata, type MetricId, type WordObservations, type WordStrata } from "./metrics.js";
import type { ArchivedProtocol, Draw, MetricCounts, ProfileSummary, ReplicateSummary, StratumSummary } from "./model.js";
import { distributionDistance } from "./distribution.js";

export type Profile = ArchivedProtocol["profiles"][number];
export type GeneratorModule = Awaited<ReturnType<typeof loadGenerator>>;

export interface ShardWitnessEntry {
  metricId: MetricId;
  draw: Draw;
}

export interface ShardResult {
  profileId: string;
  seed: number;
  file: string;
  replicate: ReplicateSummary;
  spellings: string[];
  totalLetters: number;
  syllableCounts: Record<string, number>;
  phonemeLengths: Record<string, number>;
  morphologyCounts: Record<string, number>;
  phonemes: Record<string, number>;
  trigrams: Record<string, number>;
  strata: StratumSummary[];
  reviewSamples: Draw[];
  witnesses: ShardWitnessEntry[];
}

export interface ShardAccumulator {
  add(draw: Draw): void;
  finish(): ShardResult;
}

export function emptyMetrics(): MetricCounts {
  return Object.fromEntries(METRIC_DEFINITIONS.map(({ id }) => [id, { hits: 0, eligible: 0, rate: null }])) as MetricCounts;
}

function accumulate(metrics: MetricCounts, observations: WordObservations, strata: WordStrata): void {
  for (const definition of METRIC_DEFINITIONS) {
    if (!strata[definition.denominator]) continue;
    const metric = metrics[definition.id];
    metric.eligible++;
    if (observations[definition.id]) metric.hits++;
    metric.rate = metric.hits / metric.eligible;
  }
}

function mergeMetricCounts(target: MetricCounts, source: MetricCounts): void {
  for (const definition of METRIC_DEFINITIONS) {
    const dest = target[definition.id];
    const src = source[definition.id];
    dest.hits += src.hits;
    dest.eligible += src.eligible;
    dest.rate = dest.eligible > 0 ? dest.hits / dest.eligible : null;
  }
}

function increment(counts: Record<string, number>, key: string, by = 1): void {
  counts[key] = (counts[key] ?? 0) + by;
}

function wordGenerator(
  module: GeneratorModule,
  rootEngine: string | undefined,
): { generateWord: GeneratorModule["generateWord"] } {
  if (!rootEngine) return module;
  if (!module.createGenerator) {
    throw new Error("Generator checkout must export createGenerator to capture a non-default root engine.");
  }
  return module.createGenerator(withRootEngine(module.englishConfig, rootEngine));
}

export function* generatedDraws(
  generator: GeneratorModule,
  profile: Profile,
  seed: number,
  count: number,
  rootEngine?: string,
): Generator<Draw> {
  const rand = generator.createSeededRng(seed);
  const { generateWord } = wordGenerator(generator, rootEngine);
  const options = checkoutOptions(generator, { ...profile.options, rand, trace: true });
  for (let drawIndex = 0; drawIndex < count; drawIndex++) {
    yield { profile: profile.id, seed, drawIndex, word: generateWord(options) };
  }
}

/** Shared per-shard draw accumulator used by both sequential and worker-pool capture paths. */
export function createShardAccumulator(
  profileId: string,
  seed: number,
  reviewDrawsPerReplicate: number,
  normalizationAliases: Record<string, string>,
): ShardAccumulator {
  const file = `words/${profileId}-${seed}.jsonl.gz`;
  const replicate: ReplicateSummary = { seed, words: 0, metrics: emptyMetrics() };
  const spellings = new Set<string>();
  const strata = new Map<string, StratumSummary>();
  const syllableCounts: Record<string, number> = {};
  const phonemeLengths: Record<string, number> = {};
  const morphologyCounts: Record<string, number> = {};
  const phonemes: Record<string, number> = {};
  const trigrams: Record<string, number> = {};
  const reviewSamples: Draw[] = [];
  const witnesses: ShardWitnessEntry[] = [];
  const witnessCounts = Object.fromEntries(METRIC_DEFINITIONS.map(({ id }) => [id, 0])) as Record<MetricId, number>;
  let totalLetters = 0;

  return {
    add(draw: Draw): void {
      const { word, drawIndex } = draw;
      const observations = classifyWord(word);
      const eligible = wordStrata(word);
      const morphology = eligible.affixedWords ? word.trace!.morphology!.template : "bare";
      const stratumId = `${morphology}/syllables:${word.syllables.length}`;
      let stratum = strata.get(stratumId);
      if (!stratum) {
        stratum = { id: stratumId, words: 0, metrics: emptyMetrics() };
        strata.set(stratumId, stratum);
      }
      replicate.words++;
      stratum.words++;
      spellings.add(word.written.clean);
      totalLetters += word.written.clean.length;
      increment(syllableCounts, String(word.syllables.length));
      increment(morphologyCounts, morphology);
      let phoneCount = 0;
      for (const syllable of word.syllables) {
        for (const phoneme of [...syllable.onset, ...syllable.nucleus, ...syllable.coda]) {
          const sound = phoneme.sound.replace(/ʰ/g, "");
          increment(phonemes, normalizationAliases[sound] ?? sound);
          phoneCount++;
        }
      }
      increment(phonemeLengths, String(phoneCount));
      const spelling = word.written.clean.toLowerCase();
      for (let i = 0; i + 2 < spelling.length; i++) {
        const trigram = spelling.slice(i, i + 3);
        if (/^[a-z]{3}$/.test(trigram)) increment(trigrams, trigram);
      }
      accumulate(replicate.metrics, observations, eligible);
      accumulate(stratum.metrics, observations, eligible);
      if (drawIndex < reviewDrawsPerReplicate) reviewSamples.push(draw);
      for (const definition of METRIC_DEFINITIONS) {
        if (!observations[definition.id]) continue;
        if (witnessCounts[definition.id] < 2) {
          witnessCounts[definition.id]++;
          witnesses.push({ metricId: definition.id, draw });
        }
      }
    },
    finish(): ShardResult {
      return {
        profileId,
        seed,
        file,
        replicate,
        spellings: [...spellings],
        totalLetters,
        syllableCounts,
        phonemeLengths,
        morphologyCounts,
        phonemes,
        trigrams,
        strata: [...strata.values()],
        reviewSamples,
        witnesses,
      };
    },
  };
}

/** Merge a profile's shards in canonical seed order to match sequential accumulation byte-for-byte. */
export function mergeProfileShards(
  profileId: string,
  shards: readonly ShardResult[],
  phonemeReference: Record<string, number>,
  trigramReference: Record<string, number>,
  reviewSamples: Draw[],
  witnesses: Record<string, Draw[]>,
): { summary: ProfileSummary; counts: { phonemes: Record<string, number>; trigrams: Record<string, number> }; files: string[] } {
  const spellings = new Set<string>();
  const strata = new Map<string, StratumSummary>();
  const counts = { phonemes: {} as Record<string, number>, trigrams: {} as Record<string, number> };
  const files: string[] = [];
  const summary: ProfileSummary = {
    id: profileId, words: 0, uniqueSpellings: 0, meanLetters: 0,
    syllableCounts: {}, phonemeLengths: {}, morphologyCounts: {}, metrics: emptyMetrics(), replicates: [], strata: [],
    distributions: { phonemes: distributionDistance({}, {}), trigrams: distributionDistance({}, {}) },
  };
  let totalLetters = 0;

  for (const shard of shards) {
    files.push(shard.file);
    summary.words += shard.replicate.words;
    totalLetters += shard.totalLetters;
    for (const word of shard.spellings) spellings.add(word);
    for (const [key, count] of Object.entries(shard.syllableCounts)) increment(summary.syllableCounts, key, count);
    for (const [key, count] of Object.entries(shard.phonemeLengths)) increment(summary.phonemeLengths, key, count);
    for (const [key, count] of Object.entries(shard.morphologyCounts)) increment(summary.morphologyCounts, key, count);
    for (const [key, count] of Object.entries(shard.phonemes)) increment(counts.phonemes, key, count);
    for (const [key, count] of Object.entries(shard.trigrams)) increment(counts.trigrams, key, count);
    mergeMetricCounts(summary.metrics, shard.replicate.metrics);
    for (const shardStratum of shard.strata) {
      let stratum = strata.get(shardStratum.id);
      if (!stratum) {
        stratum = { id: shardStratum.id, words: 0, metrics: emptyMetrics() };
        strata.set(shardStratum.id, stratum);
      }
      stratum.words += shardStratum.words;
      mergeMetricCounts(stratum.metrics, shardStratum.metrics);
    }
    for (const draw of shard.reviewSamples) reviewSamples.push(draw);
    for (const { metricId, draw } of shard.witnesses) {
      const key = `${profileId}/${metricId}`;
      const examples = witnesses[key] ?? (witnesses[key] = []);
      if (examples.length < 2) examples.push(draw);
    }
    summary.replicates.push(shard.replicate);
  }

  summary.uniqueSpellings = spellings.size;
  summary.meanLetters = totalLetters / summary.words;
  summary.strata = [...strata.values()].sort((a, b) => a.id.localeCompare(b.id, "en"));
  summary.distributions = {
    phonemes: distributionDistance(counts.phonemes, phonemeReference),
    trigrams: distributionDistance(counts.trigrams, trigramReference),
  };
  return { summary, counts, files };
}

export interface RunCaptureShardParams {
  generator: GeneratorModule;
  rootEngine: string | undefined;
  out: string;
  profile: Profile;
  seed: number;
  wordsPerReplicate: number;
  reviewDrawsPerReplicate: number;
  normalizationAliases: Record<string, string>;
}

/** Generate one `(profile, seed)` shard, archive it to gzipped JSONL, and collect summary data. */
export async function runCaptureShard(params: RunCaptureShardParams): Promise<ShardResult> {
  const { generator, rootEngine, out, profile, seed, wordsPerReplicate, reviewDrawsPerReplicate, normalizationAliases } = params;
  const accumulator = createShardAccumulator(profile.id, seed, reviewDrawsPerReplicate, normalizationAliases);
  const file = `words/${profile.id}-${seed}.jsonl.gz`;

  async function* lines(): AsyncGenerator<string> {
    for (const draw of generatedDraws(generator, profile, seed, wordsPerReplicate, rootEngine)) {
      accumulator.add(draw);
      yield `${JSON.stringify(draw)}\n`;
    }
  }

  await pipeline(Readable.from(lines()), createGzip(), createWriteStream(join(out, file), { flags: "wx" }));
  return accumulator.finish();
}
