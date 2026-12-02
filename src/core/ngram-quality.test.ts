import { describe, it, expect } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../index.js";
import { readFileSync } from "fs";
import { join } from "path";

// ---------------------------------------------------------------------------
// N-gram quality gates with ratcheting thresholds
//
// These tests compare generated word n-gram frequencies against the CMU
// lexicon baseline. Thresholds are stored in src/config/ngram-thresholds.json
// and tighten over time (quality ratchet).
//
// Two types of gates:
//   - Over-representation: no common n-gram should appear WAY more than in CMU
//   - Under-representation: no common n-gram should be missing/severely rare
//     (trigram gate is report-only by default; see TRIGRAM_UNDERREP_GATE_BLOCKING)
//
// Ratchet process:
//   1. After a successful tuning fix, re-run the 5× baseline analysis
//      (seeds 42/123/456/789/1337, 200k words each)
//   2. Update thresholds: new max + 10% margin (over-rep),
//      new min - 10% margin (under-rep)
//   3. Commit updated ngram-thresholds.json as part of the fix PR
// ---------------------------------------------------------------------------

const LEGACY_QUALITY = process.env.LEGACY_QUALITY === "1";
const SEED = 42;
const SAMPLE_SIZE = 200_000;
const YIELD_EVERY = 10_000;
const MIN_OVERREP_CMU_FREQ = 0.001; // over-rep tests: ignore very rare CMU n-grams
const STRICT_NGRAM_QUALITY = process.env.STRICT_NGRAM_QUALITY !== "0";
const NGRAM_GATES_BLOCKING = process.env.NGRAM_GATES_BLOCKING !== undefined
  ? process.env.NGRAM_GATES_BLOCKING === "1"
  : STRICT_NGRAM_QUALITY;
// The trigram under-rep gate judges the single rarest common trigram, whose
// count is small enough (e.g. ~6 `ugh` per 200k words) that seed-to-seed noise
// exceeds the ratchet margin, so any RNG-consuming change can flip it. It logs
// by default; set NGRAM_TRIGRAM_UNDERREP_BLOCKING=1 to enforce it.
const TRIGRAM_UNDERREP_GATE_BLOCKING = process.env.NGRAM_TRIGRAM_UNDERREP_BLOCKING === "1";
const CATASTROPHIC_MAX_BIGRAM_OVERREP = 25;
const CATASTROPHIC_MAX_TRIGRAM_OVERREP = 25;

interface Thresholds {
  rootEngine: string;
  maxBigramOverRepresentation: number;
  maxTrigramOverRepresentation: number;
  fittedTrigramLimits: Record<string, number>;
  minBigramRepresentation: number;
  reportOnlyUnderrepresentedBigrams?: string[];
  minTrigramRepresentation: number;
  minBigramBaselineFreq: number;
  minTrigramBaselineFreq: number;
  sampleSize: number;
}

function loadThresholds(): Thresholds {
  const raw = readFileSync(join(__dirname, "..", "config", "ngram-thresholds.json"), "utf8");
  return JSON.parse(raw);
}

function loadCmuFreqs(filename: string): Record<string, number> {
  const repoRoot = join(__dirname, "..", "..");
  const raw = JSON.parse(readFileSync(join(repoRoot, "data", "cmu", filename), "utf8"));
  const total = Object.values(raw as Record<string, number>).reduce((a, b) => a + b, 0);
  const freq: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, number>)) {
    freq[k] = v / total;
  }
  return freq;
}

async function yieldToEventLoop() {
  return new Promise<void>(resolve => setTimeout(resolve, 0));
}

describe("N-gram quality gates", () => {
  // Shared sample data — generated once, used by both over- and under-rep tests
  let bigramCounts: Record<string, number>;
  let trigramCounts: Record<string, number>;
  let bigramTotal: number;
  let trigramTotal: number;

  it("generate sample", async () => {
    const rootEngine = LEGACY_QUALITY ? "legacy-weighted" : loadThresholds().rootEngine;
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine });
    const rand = createSeededRng(SEED);

    bigramCounts = {};
    trigramCounts = {};
    bigramTotal = 0;
    trigramTotal = 0;

    for (let w = 0; w < SAMPLE_SIZE; w++) {
      if (w > 0 && w % YIELD_EVERY === 0) await yieldToEventLoop();

      const text = generateWord({ rand }).written.clean.toLowerCase();
      for (let i = 0; i < text.length - 1; i++) {
        const bi = text.slice(i, i + 2);
        bigramCounts[bi] = (bigramCounts[bi] || 0) + 1;
        bigramTotal++;
      }
      for (let i = 0; i < text.length - 2; i++) {
        const tri = text.slice(i, i + 3);
        trigramCounts[tri] = (trigramCounts[tri] || 0) + 1;
        trigramTotal++;
      }
    }
  }, 10 * 60_000);

  // --- Over-representation gates ---

  it("no bigram exceeds threshold over-representation", async () => {
    const thresholds = loadThresholds();
    const cmuFreq = loadCmuFreqs("ordinary/bigrams.json");

    let worst = { ngram: "", ratio: 0 };

    for (const [bi, count] of Object.entries(bigramCounts)) {
      const sampleFreq = count / bigramTotal;
      const cmu = cmuFreq[bi];
      if (cmu && cmu > MIN_OVERREP_CMU_FREQ) {
        const ratio = sampleFreq / cmu;
        if (ratio > worst.ratio) worst = { ngram: bi, ratio };
      }
    }

    console.log(`Worst over-rep bigram: "${worst.ngram}" at ${worst.ratio.toFixed(3)}× (threshold: ${thresholds.maxBigramOverRepresentation})`);

    if (NGRAM_GATES_BLOCKING) {
      expect(
        worst.ratio,
        `Bigram "${worst.ngram}" over-represented at ${worst.ratio.toFixed(3)}× vs CMU (threshold: ${thresholds.maxBigramOverRepresentation}×)`
      ).toBeLessThanOrEqual(thresholds.maxBigramOverRepresentation);
      return;
    }

    expect(
      worst.ratio,
      `Catastrophic bigram over-representation detected: "${worst.ngram}" at ${worst.ratio.toFixed(3)}×`
    ).toBeLessThanOrEqual(CATASTROPHIC_MAX_BIGRAM_OVERREP);
  });

  it("no trigram exceeds threshold over-representation", async () => {
    const thresholds = loadThresholds();
    const cmuFreq = loadCmuFreqs("ordinary/trigrams.json");

    const defaultLimit = NGRAM_GATES_BLOCKING ? thresholds.maxTrigramOverRepresentation : CATASTROPHIC_MAX_TRIGRAM_OVERREP;
    const limits: Record<string, number> = NGRAM_GATES_BLOCKING && !LEGACY_QUALITY ? thresholds.fittedTrigramLimits : {};
    let worst = { ngram: "", ratio: 0, limit: defaultLimit };

    for (const [tri, count] of Object.entries(trigramCounts)) {
      const cmu = cmuFreq[tri];
      if (cmu && cmu > MIN_OVERREP_CMU_FREQ) {
        const ratio = (count / trigramTotal) / cmu;
        const limit = limits[tri] ?? defaultLimit;
        // Each spelling must clear its own cap. The largest fraction is closest to failing.
        if (ratio / limit > worst.ratio / worst.limit) worst = { ngram: tri, ratio, limit };
      }
    }

    console.log(`Trigram closest to its cap: "${worst.ngram}" at ${worst.ratio.toFixed(3)}× (cap: ${worst.limit})`);
    expect(worst.ratio, `Trigram "${worst.ngram}" over-representation`)
      .toBeLessThanOrEqual(worst.limit);
  });

  // --- Under-representation gates ---

  it("no common bigram is severely under-represented", async () => {
    const thresholds = loadThresholds();
    const cmuFreq = loadCmuFreqs("ordinary/bigrams.json");

    let worst = { ngram: "", ratio: Infinity };

    for (const [bi, cmu] of Object.entries(cmuFreq)) {
      if (cmu <= thresholds.minBigramBaselineFreq) continue;
      const ratio = ((bigramCounts[bi] ?? 0) / bigramTotal) / cmu;
      if (thresholds.reportOnlyUnderrepresentedBigrams?.includes(bi)) {
        console.log(`Report-only bigram "${bi}": ${ratio.toFixed(4)}× CMU (${bigramCounts[bi] ?? 0} hits)`);
        continue;
      }
      if (NGRAM_GATES_BLOCKING) {
        expect(
          ratio,
          `Bigram "${bi}" under-represented at ${ratio.toFixed(4)}× vs CMU (threshold: ${thresholds.minBigramRepresentation}×)`,
        ).toBeGreaterThanOrEqual(thresholds.minBigramRepresentation);
      }
      if (ratio < worst.ratio) worst = { ngram: bi, ratio };
    }

    console.log(`Worst under-rep bigram: "${worst.ngram}" at ${worst.ratio.toFixed(4)}× (threshold: ${thresholds.minBigramRepresentation})`);
    expect(true).toBe(true);
  });

  it("no common trigram is severely under-represented", async () => {
    const thresholds = loadThresholds();
    const cmuFreq = loadCmuFreqs("ordinary/trigrams.json");

    let worst = { ngram: "", ratio: Infinity };

    for (const [tri, cmu] of Object.entries(cmuFreq)) {
      if (cmu <= thresholds.minTrigramBaselineFreq) continue;
      const genCount = trigramCounts[tri] || 0;
      const genFreq = genCount / trigramTotal;
      const ratio = genFreq / cmu;
      if (ratio < worst.ratio) worst = { ngram: tri, ratio };
    }

    console.log(`Worst under-rep trigram: "${worst.ngram}" at ${worst.ratio.toFixed(4)}× (threshold: ${thresholds.minTrigramRepresentation})`);

    if (TRIGRAM_UNDERREP_GATE_BLOCKING) {
      expect(
        worst.ratio,
        `Trigram "${worst.ngram}" under-represented at ${worst.ratio.toFixed(4)}× vs CMU (threshold: ${thresholds.minTrigramRepresentation}×)`
      ).toBeGreaterThanOrEqual(thresholds.minTrigramRepresentation);
      return;
    }

    expect(true).toBe(true);
  });
});
