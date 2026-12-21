import { availableParallelism } from "node:os";
import { Worker, parentPort, workerData } from "node:worker_threads";
import { normalizeGeneratedPhoneme } from "../../dist/core/phoneme-normalization.js";
import { sampleWords } from "./analyzer-sampling.mjs";

function isAlphaTrigram(s) {
  return /^[a-z]{3}$/.test(s);
}

export function countSamplePhonemes({ seed, count, morphology, normalization }) {
  const phonemeCounts = {};
  const normalizationLosses = {};
  const firstOccurrences = {};
  let totalPhonemes = 0;

  for (const { word, ...location } of sampleWords({ seed, count, morphology })) {
    for (const syllable of word.syllables) {
      for (const p of [...syllable.onset, ...syllable.nucleus, ...syllable.coda]) {
        const normalized = normalizeGeneratedPhoneme(p.sound, normalization);
        if (!normalized) {
          normalizationLosses[p.sound] = (normalizationLosses[p.sound] || 0) + 1;
          continue;
        }
        firstOccurrences[normalized] ??= location;
        phonemeCounts[normalized] = (phonemeCounts[normalized] || 0) + 1;
        totalPhonemes++;
      }
    }
  }

  return { phonemeCounts, totalPhonemes, normalizationLosses, firstOccurrences };
}

export function countSampleTrigrams({ seed, count, morphology }) {
  const trigramCounts = {};
  const firstOccurrences = {};
  let totalTrigrams = 0;

  for (const { word: generated, ...location } of sampleWords({ seed, count, morphology })) {
    const word = generated.written.clean.toLowerCase();
    for (let j = 0; j < word.length - 2; j++) {
      const tri = word.slice(j, j + 3);
      if (!isAlphaTrigram(tri)) continue;
      firstOccurrences[tri] ??= location;
      trigramCounts[tri] = (trigramCounts[tri] || 0) + 1;
      totalTrigrams++;
    }
  }

  return { trigramCounts, totalTrigrams, firstOccurrences };
}

function workerEnvWithoutInputType() {
  const raw = process.env.NODE_OPTIONS;
  if (!raw || !raw.includes("--input-type")) return undefined;
  const cleaned = raw.replace(/(?:^|\s)--input-type(?:=\S+|\s+\S+)?/g, " ").trim();
  return { ...process.env, NODE_OPTIONS: cleaned };
}

/** Run independent analyzer seed streams across worker threads, preserving seed order. */
export async function runAnalyzerShards({ task, seeds, countPerSeed, morphology, normalization }) {
  const runInline = task === "phonemes" ? countSamplePhonemes : countSampleTrigrams;
  if (seeds.length <= 1 || countPerSeed < 1000) {
    return seeds.map(seed => {
      console.log(`Analyzing seed ${seed} (${countPerSeed.toLocaleString()} words)...`);
      return runInline({ seed, count: countPerSeed, morphology, normalization });
    });
  }
  const workerUrl = new URL(import.meta.url);
  const concurrency = Math.max(1, Math.min(availableParallelism(), seeds.length));
  const results = new Array(seeds.length);
  let nextIdx = 0;

  async function runWorker() {
    const env = workerEnvWithoutInputType();
    const worker = new Worker(workerUrl, {
      execArgv: [],
      workerData: { __analyzerWorker: true },
      ...(env ? { env } : {}),
    });
    try {
      while (nextIdx < seeds.length) {
        const idx = nextIdx++;
        const seed = seeds[idx];
        console.log(`Analyzing seed ${seed} (${countPerSeed.toLocaleString()} words)...`);
        results[idx] = await new Promise((resolve, reject) => {
          const cleanup = () => {
            worker.off("message", onMessage);
            worker.off("error", onError);
            worker.off("exit", onExit);
          };
          const onMessage = (msg) => {
            cleanup();
            if (msg.error) reject(new Error(msg.error));
            else resolve(msg.result);
          };
          const onError = (err) => {
            cleanup();
            reject(err);
          };
          const onExit = (code) => {
            cleanup();
            reject(new Error(`Analyzer worker exited with code ${code}.`));
          };
          worker.on("message", onMessage);
          worker.on("error", onError);
          worker.on("exit", onExit);
          worker.postMessage({ task, seed, count: countPerSeed, morphology, normalization });
        });
      }
    } finally {
      await worker.terminate();
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => runWorker()));
  return results;
}

if (parentPort && workerData?.__analyzerWorker) {
  parentPort.on("message", (msg) => {
    try {
      const result = msg.task === "phonemes"
        ? countSamplePhonemes(msg)
        : countSampleTrigrams(msg);
      parentPort.postMessage({ seed: msg.seed, result });
    } catch (error) {
      parentPort.postMessage({
        seed: msg.seed,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });
}
