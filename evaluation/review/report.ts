import type { WordTrace } from "../../src/core/trace.js";
import type { OlderTrace } from "../quality/metrics.js";
import { validAnswer } from "./protocol.js";
import { validateSnapshot } from "./snapshot-data.js";
import type { ResponseRow, ReviewExport, Sample } from "./model.js";

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** The difference, or null if either value is missing. */
export const minus = (a: number | null, b: number | null) => a === null || b === null ? null : a - b;

/** Values by key. A key without values has an empty group. */
class Groups<K, V> extends Map<K, V[]> {
  of(key: K): V[] { return this.get(key) ?? []; }
}
export function groupBy<K, V>(values: V[], keyOf: (value: V) => K): Groups<K, V> {
  const groups = new Groups<K, V>();
  for (const value of values) {
    const key = keyOf(value), group = groups.of(key);
    group.push(value);
    groups.set(key, group);
  }
  return groups;
}

/** How many of the ratings are 1, 2, 3, 4 and 5. */
export const histogram = (ratings: number[]) => [1, 2, 3, 4, 5].map(rating => ratings.filter(value => value === rating).length);

/** The share of each rating. An item weighs as often as the generator drew it, however many people rated it. */
export function weightedShares(items: { draws: number; counts: number[] }[]) {
  const rated = items.filter(({ counts }) => sum(counts) > 0);
  const draws = sum(rated.map(item => item.draws));
  const totals = [0, 1, 2, 3, 4].map(index => sum(rated.map(item => item.draws * item.counts[index] / sum(item.counts))));
  const share = (total: number) => draws ? total / draws : null;
  return {
    ratings: sum(rated.flatMap(item => item.counts)),
    items: rated.length,
    draws,
    shares: {
      proportions: totals.map(share),
      share_4_5: share(totals[3] + totals[4]),
      share_1_2: share(totals[0] + totals[1]),
    },
  };
}

export function validateExport(data: ReviewExport): void {
  if (data.schema_version !== 1) throw new Error("Unsupported export schema.");
  validateSnapshot({ manifest: data.study.manifest, digest: data.study.digest, samples: data.samples });
  const spellings = new Map(data.samples.map(sample => [sample.id, sample.spelling]));
  const sessions = new Map(data.sessions.map(session => [session.id, session]));
  const unique = (values: unknown[]) => new Set(values).size === values.length && !values.includes(undefined);
  const words = (assignments: string[]) => assignments.map(id => spellings.get(id));
  for (const { assignments, chain_id, previous_session_id } of data.sessions) {
    if (!unique(words(assignments))) throw new Error("Invalid exported assignment.");
    if (previous_session_id && (!chain_id || sessions.get(previous_session_id)?.chain_id !== chain_id))
      throw new Error("Invalid exported chain relationship.");
  }
  const chained = data.sessions.filter(session => session.chain_id);
  for (const chain of groupBy(chained, session => session.chain_id).values())
    if (!unique(words(chain.flatMap(session => session.assignments)))) throw new Error("Repeated spelling in exported chain.");
  const assigned = (response: ResponseRow) => sessions.get(response.session_id)?.assignments[response.position] === response.sample_id;
  if (!unique(data.responses.map(response => response.id))
    || !unique(data.responses.map(response => `${response.session_id}:${response.position}`))
    || !data.responses.every(response => validAnswer(response) && assigned(response)))
    throw new Error("Invalid or duplicate exported response.");
}

/** One row for each spelling. Draws that share a spelling share its judgments. */
function itemSummaries({ samples, responses }: ReviewExport) {
  const spellings = new Map(samples.map(sample => [sample.id, sample.spelling]));
  const bySpelling = groupBy(responses, response => spellings.get(response.sample_id));
  return [...groupBy(samples, sample => sample.spelling)].map(([spelling, draws]) => {
    const answers = bySpelling.of(spelling);
    const rated = answers.filter(answer => answer.status === "rated");
    const unfamiliar = rated.filter(answer => !answer.familiar);
    return {
      spelling,
      draws: draws.length,
      ratings: rated.length,
      familiar: rated.length - unfamiliar.length,
      skips: answers.length - rated.length,
      sessions: new Set(rated.map(answer => answer.session_id)).size,
      distribution: histogram(rated.map(answer => answer.rating)),
      unfamiliar_distribution: histogram(unfamiliar.map(answer => answer.rating)),
    };
  }).sort((a, b) => a.spelling.localeCompare(b.spelling, "en"));
}
type ItemSummary = ReturnType<typeof itemSummaries>[number];

function distribution(samples: Sample[], items: ItemSummary[], counts: "distribution" | "unfamiliar_distribution") {
  const draws = groupBy(samples, sample => sample.spelling);
  const drawn = items.map(item => ({ draws: draws.of(item.spelling).length, counts: item[counts] }));
  const result = weightedShares(drawn.filter(item => item.draws));
  return {
    eligible_ratings: result.ratings,
    covered_spellings: result.items,
    covered_draws: result.draws,
    total_draws: samples.length,
    ...result.shares,
  };
}
type Distribution = ReturnType<typeof distribution>;

const views = (samples: Sample[], items: ItemSummary[]) => ({
  all: distribution(samples, items, "distribution"),
  unfamiliar: distribution(samples, items, "unfamiliar_distribution"),
});

export function morphology(sample: Sample) {
  const trace: (WordTrace & OlderTrace) | undefined = sample.word.trace;
  if (!trace?.morphology || trace.summary?.morphologyApplied === false) return "bare";
  const { prefix, suffix } = trace.morphology;
  if (prefix && suffix) return "prefixed-and-suffixed";
  if (prefix) return "prefixed";
  if (suffix) return "suffixed";
  return "applied-unspecified";
}

const STRATA = {
  written_length: (sample: Sample) => String([...sample.spelling].length),
  syllable_count: (sample: Sample) => String(sample.word.syllables.length),
  morphology,
};

export function buildReport(data: ReviewExport) {
  validateExport(data);
  const { study, samples, sessions, responses } = data;
  const items = itemSummaries(data);
  const ratings = sum(items.map(item => item.ratings));
  const flagged = sum(items.map(item => item.familiar));
  const answered = groupBy(responses, response => response.session_id);
  const strata = Object.entries(STRATA).map(([name, classify]) => [
    name, Object.fromEntries([...groupBy(samples, classify)].map(([key, group]) => [key, views(group, items)])),
  ] as const);
  return {
    rubric: study.manifest.rubric,
    study_id: study.id,
    snapshot_digest: study.digest,
    exported_at: data.exported_at,
    coverage: {
      draws: samples.length,
      distinct_spellings: items.length,
      rated_spellings: items.filter(item => item.ratings > 0).length,
      sessions_started: sessions.length,
      sessions_completed: sessions.filter(({ id, assignments }) => answered.of(id).length === assignments.length).length,
      ratings,
      skips: sum(items.map(item => item.skips)),
      spellings_with_three_sessions: items.filter(item => item.sessions >= 3).length,
    },
    familiarity: { flagged, ratings, response_rate: ratings ? flagged / ratings : null },
    ...views(samples, items),
    strata: Object.fromEntries(strata),
    items,
  };
}

const percentage = (value: number | null) => value === null ? "—" : `${(value * 100).toFixed(1)}%`;
const cell = (value: string) => value.replace(/\|/g, "\\|").replace(/[\r\n]/g, " ");
export const tableRow = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;

function distributionTable(label: string, rows: [string, Distribution][]): string[] {
  return [
    `| ${label} | Rated spellings | Covered draws | Ratings | 1 | 2 | 3 | 4 | 5 | 4–5 | 1–2 |`,
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...rows.map(([name, d]) => tableRow([
      name, d.covered_spellings, `${d.covered_draws}/${d.total_draws}`, d.eligible_ratings,
      ...[...d.proportions, d.share_4_5, d.share_1_2].map(percentage),
    ])),
  ];
}

export function reportMarkdown(report: ReturnType<typeof buildReport>): string {
  const { rubric, coverage, familiarity } = report;
  const lines = [
    `# Written wordlikeness: ${report.study_id}`, "",
    `Rubric: ${rubric.version} — ${rubric.question}`, "",
    rubric.labels.map((label, index) => `${index + 1}: ${label}`).join("; "), "",
    `Snapshot: ${report.snapshot_digest}`, "",
    "Descriptive pilot data. Sessions are not verified distinct people. Chains link batches within a study and are not verified distinct people either. Missing ratings are not failures; skips are excluded from score denominators. Aggregate distributions weight each spelling by its original draw multiplicity. No population estimate or generator acceptance threshold is implied.", "",
    "## Coverage", "",
    `- ${coverage.rated_spellings}/${coverage.distinct_spellings} spellings rated across ${coverage.draws} draws.`,
    `- ${coverage.sessions_completed}/${coverage.sessions_started} sessions completed; ${coverage.ratings} ratings and ${coverage.skips} skips.`,
    `- ${coverage.spellings_with_three_sessions}/${coverage.distinct_spellings} spellings have ratings from at least three sessions (collection target).`,
    `- Familiarity flagged on ${familiarity.flagged}/${familiarity.ratings} ratings (${percentage(familiarity.response_rate)}; response-weighted).`, "",
    "## Rating distributions", "",
    ...distributionTable("View", [["All", report.all], ["Unfamiliar only", report.unfamiliar]]),
    ...Object.entries(report.strata).flatMap(([name, groups]) => [
      "", `## ${name.replace(/_/g, " ")}`, "",
      ...distributionTable("Stratum / view", Object.entries(groups).flatMap(([key, { all, unfamiliar }]) => [
        [`${key} / all`, all], [`${key} / unfamiliar`, unfamiliar],
      ])),
    ]), "",
    "## Individual spellings", "",
    "Histograms retain disagreement rather than collapsing it into one average. Where multiple draws share a spelling, their judgments are shared across those draws, including in strata.", "",
    "| Spelling | Draws | Ratings | Sessions | Skips | Familiar | Counts 1 / 2 / 3 / 4 / 5 | Unfamiliar counts |",
    "|---|---:|---:|---:|---:|---:|---|---|",
    ...report.items.map(item => tableRow([
      cell(item.spelling), item.draws, item.ratings, item.sessions, item.skips, item.familiar,
      item.distribution.join(" / "), item.unfamiliar_distribution.join(" / "),
    ])),
  ];
  return `${lines.join("\n")}\n`;
}

/** Quotes a value, and keeps a spreadsheet from running it as a formula. */
function csvCell(value: unknown): string {
  const text = String(value ?? "");
  const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, "\"\"")}"`;
}

export function responseCsv(data: ReviewExport): string {
  validateExport(data);
  const spellings = new Map(data.samples.map(sample => [sample.id, sample.spelling]));
  const sessions = new Map(data.sessions.map(session => [session.id, session]));
  const draws = groupBy(data.samples, sample => sample.spelling);
  const spelling = (row: ResponseRow) => spellings.get(row.sample_id) ?? "";
  const columns: Record<string, (row: ResponseRow) => unknown> = {
    study_id: () => data.study.id,
    snapshot_digest: () => data.study.digest,
    session_id: row => row.session_id,
    chain_id: row => sessions.get(row.session_id)?.chain_id,
    previous_session_id: row => sessions.get(row.session_id)?.previous_session_id,
    response_id: row => row.id,
    position: row => row.position,
    sample_id: row => row.sample_id,
    spelling,
    draw_indices: row => draws.of(spelling(row)).map(sample => sample.draw_index).join(";"),
    status: row => row.status,
    rating: row => row.rating,
    familiar: row => row.familiar,
    comment: row => row.comment,
    received_at: row => row.received_at,
  };
  const rows = [Object.keys(columns), ...data.responses.map(row => Object.values(columns).map(read => read(row)))];
  return rows.map(row => `${row.map(csvCell).join(",")}\r\n`).join("");
}
