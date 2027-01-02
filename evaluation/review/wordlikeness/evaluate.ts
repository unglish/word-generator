import type { ResponseRow, ReviewExport } from "../model.js";
import { groupBy, histogram, sum, tableRow, validateExport } from "../report.js";
import { digest } from "../snapshot-data.js";
import { sha256 } from "./model.js";
import { METRICS, type Metric, type Metrics } from "./score.js";
import { validateMachineArtifact, type MachineArtifact, type MachineRow } from "./artifact.js";

/** Ties receive their average one-based rank. */
export function ranks(values: number[]): number[] {
  if (!values.every(Number.isFinite)) throw new Error("Ranks require finite values.");
  const sorted = [...values].sort((a, b) => a - b);
  return values.map(value => (sorted.indexOf(value) + sorted.lastIndexOf(value)) / 2 + 1);
}

export function spearman(x: number[], y: number[]): number | null {
  if (x.length !== y.length) throw new Error("Unpaired observations.");
  const middle = (x.length + 1) / 2;
  const a = ranks(x).map(rank => rank - middle);
  const b = ranks(y).map(rank => rank - middle);
  const dot = (left: number[], right: number[]) => sum(left.map((value, index) => value * right[index]));
  const spread = Math.sqrt(dot(a, a) * dot(b, b));
  return spread ? dot(a, b) / spread : null;
}

/** Stable spelling groups, independent of response order, sample ID, and rubric. */
export function splitSpelling(spelling: string): "train" | "heldout" {
  return parseInt(sha256(`issue-301-v1\0${spelling.toLowerCase()}`).slice(0, 8), 16) / 0x100000000 < 0.2 ? "heldout" : "train";
}

/** The mean, or null if there are no values or one is missing. */
function mean(values: (number | null)[]): number | null {
  const present = values.flatMap(value => value ?? []);
  return present.length && present.length === values.length ? sum(present) / present.length : null;
}

type JoinedRating = ResponseRow & { study_id: string; rubric_version: string; spelling: string };
type Familiarity = "all" | "unfamiliar" | "familiar";
type Item = ReturnType<typeof joinExports>[number];

function summarize({ spelling, metrics, ratings }: Item, rubric: string, familiarity: Familiarity) {
  const responses = ratings.filter(rating => rubric === "combined" || rating.rubric_version === rubric);
  const answered = responses.filter(rating => rating.status === "rated");
  const rated = answered.filter(({ familiar }) => familiarity === "all" || familiar === (familiarity === "familiar"));
  const scores = rated.map(({ rating }) => rating);
  return {
    spelling,
    mean: mean(scores),
    denominator: scores.length,
    distribution: histogram(scores),
    skips: responses.length - answered.length,
    familiar: answered.filter(({ familiar }) => familiar).length,
    metrics,
  };
}
type Summary = ReturnType<typeof summarize>;
interface Scored { item: Summary; machine: number; human: number }

/** Checks a metric against plain shortness, on the same words. */
function compareLengthBaseline(scored: Scored[], length: "written_length" | "syllable_count") {
  const paired = scored.flatMap(({ item, machine, human }) => {
    const size = item.metrics[length];
    return size === null ? [] : [{ machine, human, size }];
  });
  const human = paired.map(pair => pair.human);
  const candidate = spearman(paired.map(pair => pair.machine), human);
  const shorter = spearman(paired.map(pair => -pair.size), human);
  const delta_rho = candidate === null || shorter === null ? null : candidate - shorter;
  return { n: paired.length, candidate_rho: candidate, shorter_is_better_rho: shorter, delta_rho };
}

function compareMetric(items: Summary[], metric: Metric) {
  const rated = items.filter(item => item.mean !== null);
  const scored = rated.flatMap(item => {
    const machine = item.metrics[metric];
    return machine === null || item.mean === null ? [] : [{ item, machine, human: item.mean }];
  });
  const machine = scored.map(row => row.machine), human = scored.map(row => row.human);
  const machineRanks = ranks(machine), humanRanks = ranks(human);
  const rows = scored.map(({ item, machine, human }, index) => ({
    spelling: item.spelling,
    machine_score: machine,
    human_mean: human,
    denominator: item.denominator,
    distribution: item.distribution,
    machine_rank: machineRanks[index],
    human_rank: humanRanks[index],
    rank_gap: (machineRanks[index] - humanRanks[index]) / Math.max(1, scored.length - 1),
  }));
  const sorted = (key: (row: typeof rows[number]) => number) =>
    [...rows].sort((a, b) => key(a) - key(b) || a.spelling.localeCompare(b.spelling, "en"));
  const byScore = sorted(row => row.machine_score);
  return {
    metric,
    n: rows.length,
    rated_spellings: rated.length,
    rho: spearman(machine, human),
    missing_spellings: rated.filter(item => item.metrics[metric] === null).map(item => item.spelling),
    length_baselines_on_same_words: {
      written_length: compareLengthBaseline(scored, "written_length"),
      syllable_count: compareLengthBaseline(scored, "syllable_count"),
    },
    low: byScore.slice(0, 3),
    high: byScore.slice(-3).reverse(),
    disagreements: sorted(row => -Math.abs(row.rank_gap)).slice(0, 5),
  };
}

/**
 * Duplicate spellings may have different saved pronunciations. Averages distinct draws, not rubric copies;
 * a missing sound score propagates instead of biasing the average.
 */
function averageMetrics(rows: MachineRow[]): Metrics {
  const draws = [...new Map(rows.map(row => [row.draw_index, row.scores.metrics])).values()];
  const averages: Metrics = { ...draws[0] };
  for (const metric of METRICS) averages[metric] = mean(draws.map(draw => draw[metric]));
  return averages;
}

/** Pairs each frozen word with its scores, and gathers the ratings of every study by spelling. */
function joinExports(exports: ReviewExport[], artifact: MachineArtifact) {
  validateMachineArtifact(artifact);
  if (new Set(exports.map(data => data.study.id)).size !== exports.length)
    throw new Error("Provide one export per study; repeated exports would double-count judgments.");
  const draws = exports.flatMap(data => {
    validateExport(data);
    const machine = artifact.studies.find(study => study.study_id === data.study.id);
    if (machine?.snapshot_digest !== data.study.digest) throw new Error("Scores do not match exported snapshot provenance.");
    return data.samples.map((sample, index) => {
      const row = machine.rows[index];
      const word_digest = digest(sample.word);
      if (row.sample_id !== sample.id || row.spelling !== sample.spelling || row.word_digest !== word_digest)
        throw new Error("Machine sample/spelling mismatch.");
      if (word_digest !== digest(exports[0].samples[index]?.word ?? null))
        throw new Error("Rubric studies must reuse the same frozen words in draw order.");
      return { study_id: data.study.id, row, trace: sample.word.trace };
    });
  });
  const spellings = new Map(draws.map(({ row }) => [row.sample_id, row.spelling]));
  const ratings = groupBy(exports.flatMap(({ study, responses }) => responses.map((response): JoinedRating => ({
    ...response, study_id: study.id, rubric_version: study.manifest.rubric.version, spelling: spellings.get(response.sample_id) ?? "",
  }))), rating => rating.spelling);
  return [...groupBy(draws, draw => draw.row.spelling)].map(([spelling, group]) => ({
    spelling,
    metrics: averageMetrics(group.map(draw => draw.row)),
    machine_rows: group.map(({ study_id, row }) => ({ study_id, row })),
    ratings: ratings.get(spelling) ?? [],
    trace_evidence: [...groupBy(group, draw => draw.row.word_digest).values()].map(([{ row, trace }]) =>
      ({ sample_id: row.sample_id, word_digest: row.word_digest, trace })),
    split: splitSpelling(spelling),
  })).sort((a, b) => a.spelling.localeCompare(b.spelling, "en"));
}

export function evaluate(exports: ReviewExport[], artifact: MachineArtifact) {
  const items = joinExports(exports, artifact);
  const rubrics = [...new Set(exports.map(data => data.study.manifest.rubric.version))].sort();
  const familiarities: Familiarity[] = ["all", "unfamiliar", "familiar"];
  const views = ["combined", ...rubrics].flatMap(rubric => familiarities.map(familiarity => {
    const summaries = items.map(item => summarize(item, rubric, familiarity));
    return { rubric, familiarity, items: summaries, comparisons: METRICS.map(metric => compareMetric(summaries, metric)) };
  }));
  return {
    version: "wordlikeness-evaluation-v1",
    machine_digest: artifact.digest,
    sources: exports.map(data => ({
      study_id: data.study.id, rubric: data.study.manifest.rubric, snapshot_digest: data.study.digest,
      exported_at: data.exported_at, export_digest: digest(data),
    })),
    analysis: "Descriptive only; no coefficients, smoothing choices, or combined model fitted to ratings. Both rubrics pooled in the primary view; separate views are sensitivity analyses, not causal wording comparisons.",
    limitation: "Anonymous batches and sessions are not verified independent people. Continued reviewing can repeat contributors. No population confidence intervals or reviewer-level generalization are justified. Comments remain qualitative, not training labels.",
    split: { seed: "issue-301-v1", rule: "SHA-256(seed + NUL + lowercase spelling), first 32 bits / 2^32 < 0.2 is heldout; reserved for future fitting, not used to claim validation here." },
    items,
    views,
  };
}
type Evaluation = ReturnType<typeof evaluate>;
type Comparison = Evaluation["views"][number]["comparisons"][number];

const format = (value: number | null) => value === null ? "missing/undefined" : value.toFixed(3);
const rarest = <T extends { probability: number | null }>(components: T[]) =>
  [...components].sort((a, b) => (a.probability ?? 0) - (b.probability ?? 0)).slice(0, 3);

function traceEvidence({ spelling, machine_rows, trace_evidence }: Item): string[] {
  const evidence = trace_evidence.flatMap(({ sample_id, word_digest, trace }) => {
    const scores = machine_rows.find(({ row }) => row.word_digest === word_digest)?.row.scores;
    return ["", `Sample ${sample_id}; word digest ${word_digest}.`, "",
      "Saved observations below describe the generated form, not a causal explanation of a human rating. Morphology explanations remain hypotheses.", "",
      "```json", JSON.stringify({
        saved_syllables: scores?.saved_syllables,
        rarest_constituents: rarest(scores?.sound.components ?? []),
        lowest_probability_trigrams: rarest(scores?.orthographic.components ?? []),
        diagnostics: scores?.sound.diagnostics,
        stages: trace?.stages.filter(stage => digest(stage.before) !== digest(stage.after)),
        graphemeSelections: trace?.graphemeSelections,
        structural: trace?.structural,
        repairs: trace?.repairs,
        morphology: trace?.morphology,
      }, null, 2), "```"];
  });
  return ["", `### Trace evidence: ${spelling}`, ...evidence];
}

const viewTable = ({ rubric, familiarity, comparisons }: Evaluation["views"][number]) => [
  "", `## ${rubric} / ${familiarity}`, "",
  "| Metric | Covered / rated spellings | Spearman | Δ vs shorter spelling | Δ vs fewer syllables |", "|---|---:|---:|---:|---:|",
  ...comparisons.map(({ metric, n, rated_spellings, rho, length_baselines_on_same_words: baselines }) => tableRow([
    metric, `${n}/${rated_spellings}`, format(rho), format(baselines.written_length.delta_rho), format(baselines.syllable_count.delta_rho),
  ])),
];

const disagreementTable = ({ metric, low, high, disagreements }: Comparison) => [
  "", `### ${metric}`, "",
  `Low: ${low.map(row => row.spelling).join(", ")}. High: ${high.map(row => row.spelling).join(", ")}.`, "",
  "| Spelling | Machine | Human mean | n | Counts 1–5 | Rank gap |", "|---|---:|---:|---:|---|---:|",
  ...disagreements.map(row => tableRow([
    row.spelling, format(row.machine_score), format(row.human_mean), row.denominator, row.distribution.join(" / "), format(row.rank_gap),
  ])),
];

export function evaluationMarkdown(report: Evaluation): string {
  const candidates = report.views[0].comparisons.filter(({ metric }) => !["written_length", "syllable_count"].includes(metric));
  const selected = new Set(candidates.flatMap(({ low, high, disagreements }) => [...low, ...high, ...disagreements].map(row => row.spelling)));
  const lines = [
    "# Private exploratory wordlikeness report", "", report.analysis, "", report.limitation, "",
    "Paper-based scores use an adapted CMU grammar and maximum-likelihood constituent probabilities. Typicality normalization and character trigrams are unvalidated extensions. These results do not replicate the paper's spoken task or establish a percentage English, acceptance gate, or calibrated prediction.", "",
    "Skips are excluded from rating denominators. Mean ratings are compared once per distinct spelling, with average ranks for ties. Familiar-only and unfamiliar-only views retain their denominators. A null correlation means insufficient coverage or no rank variation.", "",
    "Length-baseline deltas compare each candidate with negative length (shorter-is-better) on exactly the same words; positive deltas are descriptive advantages, not proven predictive improvement. Raw length rows retain positive lengths. Sound scores for repeated spellings average their original draws, with any missing draw making that spelling's sound metric missing.", "",
    `Machine artifact: ${report.machine_digest}`, "",
    ...report.sources.map(source => `- ${source.study_id}: ${source.exported_at}, snapshot ${source.snapshot_digest}, export ${source.export_digest}`),
    ...report.views.flatMap(viewTable), "",
    "## Representative scores and disagreements", "",
    "Selection is mechanical: three lowest/highest machine scores and five largest absolute percentile-rank gaps per candidate in the combined all-ratings view. Inspect all details in report.json; small denominators make rankings unstable. Positive gaps mean the machine ranks the spelling higher than the ratings do.",
    ...candidates.flatMap(disagreementTable),
    ...[...selected].flatMap(spelling => report.items.filter(item => item.spelling === spelling).flatMap(traceEvidence)), "",
    "## Interpretation", "",
    "Use the signed correlations and paired length-baseline deltas above to compare candidates descriptively. Coverage differences, familiarity sensitivity, repeated contributors, and the small pilot prevent selecting a validated winner. Do not tune the generator or choose thresholds from this report. Any fitted follow-up must group all ratings and rubric copies of a spelling in the same deterministic split; its small held-out set supports tentative conclusions only.",
  ];
  return `${lines.join("\n")}\n`;
}
