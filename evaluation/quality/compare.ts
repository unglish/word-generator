import { environmentDifference, type EnvironmentDifference, type ReferenceRole } from "./environment.js";
import type { DistributionScore } from "./distribution.js";
import type { MetricDefinition } from "./metrics.js";
import type { Manifest, MetricCounts, ProfileSummary, RunDigests, RunEnvironment, RunSummary } from "./model.js";
import type { Run } from "./run-files.js";

type Measure = number | null;
/** One number in each run. It is null where a run has nothing to measure. */
interface Change {
  baseline: Measure;
  candidate: Measure;
  delta: Measure;
  /** Present when the comparison has a previous step. */
  previous?: Measure;
  deltaVsPrevious?: Measure;
}
interface MetricChange { hits: Change; eligible: Change; rate: Change }
type DistributionChange = Record<keyof DistributionScore, Change>;

interface ProfileComparison {
  id: string;
  words: number;
  uniqueSpellings: Change;
  meanLetters: Change;
  syllableCounts: Record<string, Change>;
  phonemeLengths: Record<string, Change>;
  morphologyCounts: Record<string, Change>;
  distributions: { phonemes: DistributionChange; trigrams: DistributionChange };
  /** `replicates` holds the rate in each seed's stream. */
  metrics: (MetricChange & { id: string; replicates: (Change & { seed: number })[] })[];
  strata: { id: string; words: Change; share: Change; metrics: Record<string, MetricChange> }[];
}

interface GeneratorProvenance extends Pick<Manifest["generator"], "commit" | "dirty" | "sourceDigest"> {
  role: ReferenceRole | "candidate";
  runId: string;
}

export interface ComparisonReport extends RunDigests {
  schemaVersion: 2;
  baselineId: string;
  candidateId: string;
  previousId?: string;
  cohort: RunSummary["cohort"];
  definitions: readonly MetricDefinition[];
  /** Present only when a reference came from another environment; see environment.ts. */
  environmentDifferences?: EnvironmentDifference[];
  /** Present when comparing runs with manifests, rather than summaries alone. */
  generatorProvenance?: GeneratorProvenance[];
  profiles: ProfileComparison[];
}

/** The digests cover the profiles, seeds, draw counts, metric definitions, evaluator and references. */
function requireCompatible(baseline: RunSummary, candidate: RunSummary): void {
  for (const field of ["cohort", "protocolDigest", "evaluatorDigest", "referenceDigest"] as const) {
    if (baseline[field] === candidate[field]) continue;
    const advice = field === "evaluatorDigest"
      ? " Run quality:pr or regenerate both revisions with the same harness and environment, then compare those runs. A fidelity probe cannot bridge an evaluator change."
      : "";
    throw new Error(`Incompatible quality summaries: ${field} differs.${advice}`);
  }
}

const difference = (from: Measure, to: Measure): Measure => from === null || to === null ? null : to - from;
const byId = <T extends { id: string }>(items: readonly T[], id: string): T | undefined =>
  items.find(item => item.id === id);

function compareProfile(
  baseline: ProfileSummary, candidate: ProfileSummary, previous: ProfileSummary | undefined,
  definitions: readonly MetricDefinition[],
): ProfileComparison {
  const runs = [baseline, candidate, ...previous ? [previous] : []];
  const change = (measure: (profile: ProfileSummary) => Measure): Change => {
    const [before, after, prior] = runs.map(measure);
    return {
      baseline: before, candidate: after, delta: difference(before, after),
      ...(prior !== undefined && { previous: prior, deltaVsPrevious: difference(prior, after) }),
    };
  };
  const forEvery = <T>(keysOf: (profile: ProfileSummary) => string[], compare: (key: string) => T): Record<string, T> =>
    Object.fromEntries([...new Set(runs.flatMap(keysOf))].sort().map(key => [key, compare(key)]));
  const histogram = (name: "syllableCounts" | "phonemeLengths" | "morphologyCounts") =>
    forEvery(profile => Object.keys(profile[name]), bin => change(profile => profile[name][bin] ?? 0));
  const distribution = (name: "phonemes" | "trigrams"): DistributionChange => ({
    jensenShannonBits: change(profile => profile.distributions[name].jensenShannonBits),
    missingReferenceMass: change(profile => profile.distributions[name].missingReferenceMass),
    unseenGeneratedMass: change(profile => profile.distributions[name].unseenGeneratedMass),
  });
  /** A run may lack a stratum, which then has no eligible words. */
  const metric = (id: string, countsOf: (profile: ProfileSummary) => MetricCounts | undefined): MetricChange => {
    const count = (profile: ProfileSummary) =>
      Object.entries(countsOf(profile) ?? {}).find(([key]) => key === id)?.[1] ?? { hits: 0, eligible: 0, rate: null };
    return {
      hits: change(profile => count(profile).hits),
      eligible: change(profile => count(profile).eligible),
      rate: change(profile => count(profile).rate),
    };
  };
  return {
    id: baseline.id, words: baseline.words,
    uniqueSpellings: change(profile => profile.uniqueSpellings), meanLetters: change(profile => profile.meanLetters),
    syllableCounts: histogram("syllableCounts"), phonemeLengths: histogram("phonemeLengths"),
    morphologyCounts: histogram("morphologyCounts"),
    distributions: { phonemes: distribution("phonemes"), trigrams: distribution("trigrams") },
    metrics: definitions.map(({ id }) => ({
      id, ...metric(id, profile => profile.metrics),
      replicates: baseline.replicates.map(({ seed }) => {
        const inStream = (profile: ProfileSummary) => profile.replicates.find(replicate => replicate.seed === seed);
        return { seed, ...metric(id, profile => inStream(profile)?.metrics).rate };
      }),
    })),
    strata: Object.values(forEvery(profile => profile.strata.map(stratum => stratum.id), id => ({
      id,
      words: change(profile => byId(profile.strata, id)?.words ?? 0),
      share: change(profile => (byId(profile.strata, id)?.words ?? 0) / profile.words),
      metrics: Object.fromEntries(definitions.map(definition =>
        [definition.id, metric(definition.id, profile => byId(profile.strata, id)?.metrics)])),
    }))),
  };
}

export function compareSummaries(baseline: RunSummary, candidate: RunSummary, previous?: RunSummary): ComparisonReport {
  requireCompatible(baseline, candidate);
  if (previous) requireCompatible(baseline, previous);
  const { cohort, protocolDigest, evaluatorDigest, referenceDigest, definitions } = baseline;
  return {
    schemaVersion: 2, baselineId: baseline.id, candidateId: candidate.id, ...(previous && { previousId: previous.id }),
    cohort, protocolDigest, evaluatorDigest, referenceDigest, definitions,
    profiles: baseline.profiles.map((profile, index) =>
      compareProfile(profile, candidate.profiles[index], previous?.profiles[index], definitions)),
  };
}

interface CompareRunsOptions {
  /** More runs whose fidelity probes may vouch for a reference from another environment. */
  probes?: readonly Manifest[];
  strictEnvironment?: boolean;
}

/** Check summary compatibility before offering environment-probe guidance. */
export function compareRuns(
  { baseline, candidate, previous }: { baseline: Run; candidate: Run; previous?: Run },
  { probes = [], strictEnvironment = false }: CompareRunsOptions = {},
): ComparisonReport {
  const report = compareSummaries(baseline.summary, candidate.summary, previous?.summary);
  const references: { role: ReferenceRole; manifest: Manifest }[] = [
    { role: "baseline", manifest: baseline.manifest },
    ...previous ? [{ role: "previous" as const, manifest: previous.manifest }] : [],
  ];
  const evidence = [candidate.manifest, ...references.map(({ manifest }) => manifest), ...probes];
  const environmentDifferences = references.flatMap(({ role, manifest }) =>
    environmentDifference(role, manifest, candidate.manifest, evidence, strictEnvironment) ?? []);
  return {
    ...report, ...(environmentDifferences.length && { environmentDifferences }),
    generatorProvenance: [...references, { role: "candidate" as const, manifest: candidate.manifest }]
      .map(({ role, manifest: { id, generator: { commit, dirty, sourceDigest } } }) =>
        ({ role, runId: id, commit, dirty, sourceDigest })),
  };
}

const cell = (value: string): string => value.replace(/\|/g, "\\|").replace(/[\r\n]/g, " ");
type Format = (value: Measure) => string;
const fixed = (digits: number): Format => value => value === null ? "n/a" : value.toFixed(digits);
const signed: Format = value => value === null ? "n/a" : `${value > 0 ? "+" : ""}${value.toFixed(3)}`;
const points: Format = value => signed(value === null ? null : value * 100);
const runtime = ({ node, platform, arch, packageLockDigest }: RunEnvironment): string =>
  `Node ${cell(node)} ${cell(platform)}/${cell(arch)}, lock ${packageLockDigest.slice(0, 12)}`;

/** A table of changes. Each row's label comes first. `rest` holds the columns that only a comparison with a previous step has. */
function table(columns: string, rest: string, rows: readonly (readonly string[])[], hasPrevious: boolean): string[] {
  const [label, ...measures] = [...columns.split(" | "), ...hasPrevious ? rest.split(" | ") : []];
  return [
    "", `| ${[label, ...measures].join(" | ")} |`, `|---|${measures.map(() => "---:|").join("")}`,
    ...rows.map(row => `| ${row.join(" | ")} |`),
  ];
}
/** The cells for one change: both runs and the difference, then the previous step and the difference from it. */
const cells = ({ baseline, candidate, delta, previous, deltaVsPrevious = null }: Change, show: Format, showDelta: Format): string[] =>
  [show(baseline), show(candidate), showDelta(delta), ...previous === undefined ? [] : [show(previous), showDelta(deltaVsPrevious)]];

function metricCells({ hits, eligible, rate, replicates }: ProfileComparison["metrics"][number]): string[] {
  const observed = (run: "baseline" | "candidate" | "previous") => {
    const share = rate[run] ?? null;
    return `${hits[run]}/${eligible[run]} (${share === null ? "n/a" : `${(share * 100).toFixed(3)}%`})`;
  };
  const range = (key: "delta" | "deltaVsPrevious") => {
    const deltas = replicates.flatMap(replicate => replicate[key] ?? []);
    return deltas.length ? `${points(Math.min(...deltas))} to ${points(Math.max(...deltas))}` : "n/a to n/a";
  };
  return [
    observed("baseline"), observed("candidate"), points(rate.delta), String(eligible.delta), range("delta"),
    ...rate.previous === undefined ? [] :
      [observed("previous"), points(rate.deltaVsPrevious ?? null), String(eligible.deltaVsPrevious), range("deltaVsPrevious")],
  ];
}

function profileLines(profile: ProfileComparison, definitions: readonly MetricDefinition[], hasPrevious: boolean): string[] {
  const changes = (heading: string, rows: string[][]) =>
    table(`${heading} | Original baseline | Candidate | Change`, "Previous step | Change vs previous", rows, hasPrevious);
  return [
    "", `## ${cell(profile.id)}`, "", `${profile.words} draws per run.`,
    ...changes("Measure", [
      ["Unique spellings", ...cells(profile.uniqueSpellings, fixed(3), signed)],
      ["Mean letters", ...cells(profile.meanLetters, fixed(3), signed)],
    ]),
    "", "Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.",
    ...changes("Distribution / measure", Object.entries(profile.distributions).flatMap(([name, measures]) =>
      Object.entries(measures).map(([measure, change]) => [`${name} / ${measure}`, ...cells(change, fixed(6), fixed(6))]))),
    ...table("Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range",
      "Previous hits/eligible (rate) | Δ pp vs previous | Δ eligible vs previous | Replicate Δ pp vs previous",
      profile.metrics.map((metric, index) =>
        [`${cell(definitions[index].label)} / ${definitions[index].direction}`, ...metricCells(metric)]), hasPrevious),
    ...table("Stratum | Original draws | Candidate draws | Change", "Previous draws | Change vs previous",
      profile.strata.map(({ id, words }) => [cell(id), ...cells(words, String, String)]), hasPrevious),
  ];
}

const environmentLines = (differences: readonly EnvironmentDifference[]): string[] => [
  "", "## Environment differences", "",
  "These references were produced in a different runtime or dependency lock than the candidate. Each was accepted because a run captured in the candidate's environment regenerated that reference's fixed review draws byte for byte (the fidelity probe). That is strong evidence, not proof, that every archived word would regenerate identically. The probe tests generation only: a difference in the evaluation runtime is disclosed here but not tested. Pass --strict-environment to refuse such comparisons.", "",
  "| Reference | Run | Generation: reference → candidate | Evaluation: reference → candidate | Fidelity probe run |",
  "|---|---|---|---|---|",
  ...differences.map(({ role, runId, generation, evaluation, fidelityProbeRunId }) => `| ${[
    role, cell(runId), ...[generation, evaluation].map(({ reference, candidate }) => `${runtime(reference)} → ${runtime(candidate)}`),
    cell(fidelityProbeRunId),
  ].join(" | ")} |`),
];

export function comparisonMarkdown(report: ComparisonReport): string {
  const { previousId, generatorProvenance, environmentDifferences = [], definitions } = report;
  return `${[
    `# Quality comparison: ${cell(report.candidateId)}`, "",
    `Original baseline: ${cell(report.baselineId)}. Cohort: ${report.cohort}.${previousId === undefined ? "" : ` Previous step: ${cell(previousId)}.`}`, "",
    ...generatorProvenance ? [
      "| Role | Run | Generator commit | Generator state | Source digest |", "|---|---|---|---|---|",
      ...generatorProvenance.map(({ role, runId, commit, dirty, sourceDigest }) =>
        `| ${role} | ${cell(runId)} | ${cell(commit)} | ${dirty ? "dirty (uncommitted generator changes)" : "clean"} | ${cell(sourceDigest)} |`), "",
    ] : [],
    "These are sample observations, not paired words or human-quality proof. A change to how a stage draws can change that stage's later choices in the word. With per-stage random streams (#556) on both sides, under the same stream scheme, the other stages' draws stay the same while the same root attempt is selected; when either run predates them, it can change every later word in the stream. Replicate ranges describe variation across seed streams; they are not confidence intervals. Zero observed invariant violations does not prove the invariant for every possible output. No automatic pass/fail judgment is made.", "",
    "Rates show hits/eligible words; n/a means no eligible words. Deltas are percentage points (candidate minus reference). Changing eligibility and output composition can change aggregate rates; inspect the strata and count distributions in the JSON report. Directions describe individual diagnostics, not an overall quality score.", "",
    `Protocol: ${report.protocolDigest}. Evaluator: ${report.evaluatorDigest}. Reference: ${report.referenceDigest}.`,
    ...environmentDifferences.length ? environmentLines(environmentDifferences) : [],
    ...report.profiles.flatMap(profile => profileLines(profile, definitions, previousId !== undefined)),
  ].join("\n")}\n`;
}
