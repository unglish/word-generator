import { describe, expect, it } from "vitest";
import { compareSummaries, comparisonMarkdown } from "./compare.js";
import { METRIC_DEFINITIONS } from "./metrics.js";
import type { MetricCount, MetricCounts, RunSummary } from "./model.js";

const METRIC = "polysyllable_missing_primary";

function count(hits: number, eligible: number): MetricCount {
  return { hits, eligible, rate: eligible ? hits / eligible : null };
}

function counts(words: number, hits = 0, eligible = words): MetricCounts {
  const values = Object.fromEntries(METRIC_DEFINITIONS.map(definition => [definition.id, count(0, words)])) as MetricCounts;
  values[METRIC] = count(hits, eligible);
  return values;
}

function summary(id: string, hits = [6, 6], eligible = [40, 40]): RunSummary {
  const totalHits = hits.reduce((sum, value) => sum + value, 0);
  const totalEligible = eligible.reduce((sum, value) => sum + value, 0);
  const distributions = {
    phonemes: { jensenShannonBits: 0.02, missingReferenceMass: 0.01, unseenGeneratedMass: 0.003 },
    trigrams: { jensenShannonBits: 0.2, missingReferenceMass: 0.1, unseenGeneratedMass: 0.03 },
  };
  return {
    schemaVersion: 1, id, cohort: "development", protocolDigest: "protocol", evaluatorDigest: "evaluator", referenceDigest: "reference",
    definitions: METRIC_DEFINITIONS,
    profiles: [{
      id: "default-lexicon", words: 100, uniqueSpellings: 95, meanLetters: 7,
      syllableCounts: { "1": 20, "2": 80 }, phonemeLengths: { "3": 20, "6": 80 },
      morphologyCounts: { bare: 100 }, distributions,
      metrics: counts(100, totalHits, totalEligible),
      replicates: hits.map((value, index) => ({ seed: 11 + index * 11, words: 50, metrics: counts(50, value, eligible[index]) })),
      strata: [
        { id: "bare:1", words: 20, metrics: counts(20, 0, 0) },
        { id: "bare:2", words: 80, metrics: counts(80, totalHits, totalEligible) },
      ],
    }],
  };
}

describe("quality comparison", () => {
  it("preserves cumulative improvement and a regression from the previous step", () => {
    const baseline = summary("baseline", [8, 8]);
    const previous = summary("step-one", [1, 1]);
    const candidate = summary("step-two", [2, 4]);
    const report = compareSummaries(baseline, candidate, previous);
    const metric = report.profiles[0].metrics.find(value => value.id === METRIC)!;

    expect(metric.hits).toEqual({ baseline: 16, candidate: 6, delta: -10, previous: 2, deltaVsPrevious: 4 });
    expect(metric.eligible).toMatchObject({ baseline: 80, candidate: 80, delta: 0 });
    expect(metric.rate.delta).toBeCloseTo(-0.125);
    expect(metric.rate.deltaVsPrevious).toBeCloseTo(0.05);
    expect(metric.replicates.map(({ seed }) => seed)).toEqual([11, 22]);
    expect(metric.replicates.map(({ delta }) => delta?.toFixed(3))).toEqual(["-0.150", "-0.100"]);
    expect(metric.replicates[1].deltaVsPrevious).toBeCloseTo(0.075);
    expect(comparisonMarkdown(report)).toContain("| 16/80 (20.000%) | 6/80 (7.500%) | -12.500 | 0 | -15.000 to -10.000 | 2/80 (2.500%) | +5.000 | 0 | +2.500 to +7.500 |");
    expect(report).not.toHaveProperty("passed");
  });

  it("reports changed eligibility without pretending the same words were paired", () => {
    const report = compareSummaries(summary("baseline", [4, 4], [40, 40]), summary("candidate", [4, 4], [20, 20]));
    const metric = report.profiles[0].metrics.find(value => value.id === METRIC)!;
    expect(metric.eligible.delta).toBe(-40);
    expect(metric.rate.delta).toBeCloseTo(0.1);
    expect(metric.hits.delta).toBe(0);
    expect(metric.rate).not.toHaveProperty("deltaVsPrevious");
  });

  it("leaves rates and deltas unavailable when an endpoint has no eligible cases", () => {
    const report = compareSummaries(summary("baseline", [0, 0], [0, 0]), summary("candidate", [0, 0], [20, 20]));
    const metric = report.profiles[0].metrics.find(value => value.id === METRIC)!;
    expect(metric.rate).toEqual({ baseline: null, candidate: 0, delta: null });
    expect(metric.replicates.map(({ delta }) => delta)).toEqual([null, null]);
    expect(comparisonMarkdown(report)).toContain("| 0/0 (n/a) | 0/40 (0.000%) | n/a | 40 | n/a to n/a |");
  });

  it("retains disappearing, new, and previous-only strata with null missing rates", () => {
    const baseline = summary("baseline");
    const candidate = summary("candidate");
    const previous = summary("previous");
    candidate.profiles[0].strata = [
      { id: "affixed:3", words: 100, metrics: counts(100, 12, 80) },
    ];
    candidate.profiles[0].morphologyCounts = { affixed: 100 };
    candidate.profiles[0].syllableCounts = { "3": 100 };
    candidate.profiles[0].phonemeLengths = { "9": 100 };
    candidate.profiles[0].uniqueSpellings = 75;
    candidate.profiles[0].meanLetters = 9;
    previous.profiles[0].strata = [{ id: "affixed:4", words: 100, metrics: counts(100, 12, 80) }];
    const profile = compareSummaries(baseline, candidate, previous).profiles[0];
    const disappeared = profile.strata.find(stratum => stratum.id === "bare:2")!;
    const added = profile.strata.find(stratum => stratum.id === "affixed:3")!;
    const priorOnly = profile.strata.find(stratum => stratum.id === "affixed:4")!;

    expect(disappeared.words).toMatchObject({ baseline: 80, candidate: 0, delta: -80 });
    expect(disappeared.metrics[METRIC].eligible.candidate).toBe(0);
    expect(disappeared.metrics[METRIC].rate).toMatchObject({ candidate: null, delta: null });
    expect(added.share).toMatchObject({ baseline: 0, candidate: 1, delta: 1 });
    expect(added.metrics[METRIC].rate.baseline).toBeNull();
    expect(priorOnly.words).toMatchObject({ baseline: 0, candidate: 0, previous: 100 });
    expect(priorOnly.metrics[METRIC].hits.previous).toBe(12);
    expect(profile.syllableCounts["3"]).toMatchObject({ baseline: 0, candidate: 100 });
    expect(profile.phonemeLengths["9"]).toMatchObject({ baseline: 0, candidate: 100 });
    expect(profile.morphologyCounts.bare).toMatchObject({ baseline: 100, candidate: 0 });
    expect(profile.uniqueSpellings.delta).toBe(-20);
    expect(profile.meanLetters.delta).toBe(2);
  });

  it("reports corpus changes without classifying them as quality gains", () => {
    const baseline = summary("baseline");
    const candidate = summary("candidate");
    const previous = summary("previous");
    candidate.profiles[0].distributions.phonemes.jensenShannonBits = 0.01;
    candidate.profiles[0].distributions.trigrams.unseenGeneratedMass = null;
    previous.profiles[0].distributions.phonemes.jensenShannonBits = 0.005;
    const report = compareSummaries(baseline, candidate, previous);
    expect(report.profiles[0].distributions.phonemes.jensenShannonBits).toEqual({
      baseline: 0.02, candidate: 0.01, delta: -0.01, previous: 0.005, deltaVsPrevious: 0.005,
    });
    expect(report.profiles[0].distributions.trigrams.unseenGeneratedMass.delta).toBeNull();
  });

  it.each([
    ["cohort", { cohort: "validation" }], ["protocol", { protocolDigest: "different" }],
    ["evaluator", { evaluatorDigest: "different" }], ["reference", { referenceDigest: "different" }],
  ] as const)("rejects an incompatible %s in candidate and previous summaries", (_, change) => {
    const incompatible = { ...summary("incompatible"), ...change };
    expect(() => compareSummaries(summary("baseline"), incompatible)).toThrow("Incompatible quality summaries");
    expect(() => compareSummaries(summary("baseline"), summary("candidate"), incompatible)).toThrow("Incompatible quality summaries");
  });

  it("matches replicate identities rather than their array position", () => {
    const candidate = summary("candidate", [2, 4]);
    candidate.profiles[0].replicates.reverse();
    const metric = compareSummaries(summary("baseline", [8, 8]), candidate).profiles[0].metrics.find(value => value.id === METRIC)!;
    expect(metric.replicates.map(({ delta }) => delta?.toFixed(3))).toEqual(["-0.150", "-0.100"]);
  });

  it("identifies both references in Markdown", () => {
    const markdown = comparisonMarkdown(compareSummaries(summary("baseline"), summary("candidate"), summary("previous")));
    expect(markdown).toContain("Original baseline: baseline");
    expect(markdown).toContain("Previous step: previous");
    expect(markdown).toContain("Δ eligible vs previous");
  });
});
