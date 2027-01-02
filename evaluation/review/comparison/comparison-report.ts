import { validAnswer } from "../protocol.js";
import { groupBy, histogram, sum, weightedShares } from "../report.js";
import { validatePlan } from "./comparison-allocation.js";
import { CONDITIONS } from "./comparison-freeze.js";
import type { ComparisonExport, ComparisonItem, ComparisonResponse } from "./comparison-model.js";

export function validateComparisonExport(data: ComparisonExport): void {
  if (data.version !== "written-comparison-export-v1") throw new Error("Unsupported comparison export.");
  validatePlan(data.comparison, data.plan);
  const sessions = new Map(data.plan.sessions.map(session => [session.id, session]));
  const isPlanned = ({ session_id, position, item_id }: ComparisonResponse) => sessions.get(session_id)?.item_ids[position] === item_id;
  if (new Set(data.responses.map(response => response.id)).size !== data.responses.length
    || new Set(data.responses.map(response => `${response.session_id}:${response.position}`)).size !== data.responses.length
    || !data.responses.every(response => validAnswer(response.answer) && isPlanned(response)))
    throw new Error("Invalid or duplicate comparison response.");
}

/** One word that a participant was to see, and the answer if it came. */
interface Planned { participant: string; presentation: number; item: ComparisonItem; response: ComparisonResponse | undefined }
type View = "all" | "unfamiliar";

function ratingOf({ response }: Planned, view: View): number | null {
  if (response?.answer.status !== "rated" || (view === "unfamiliar" && response.answer.familiar)) return null;
  return response.answer.rating;
}
const ratingsOf = (rows: Planned[], view: View) => rows.flatMap(row => ratingOf(row, view) ?? []);

function plannedWords({ comparison, plan, responses }: ComparisonExport): Planned[] {
  const items = new Map(comparison.items.map(item => [item.id, item]));
  const answers = new Map(responses.map(response => [`${response.session_id}:${response.position}`, response]));
  return plan.sessions.flatMap(session => session.item_ids.flatMap((id, position) => {
    const item = items.get(id);
    const presentation = session.ordinal * comparison.registration.session_length + position;
    return item ? [{ participant: session.participant_slot, presentation, item, response: answers.get(`${session.id}:${position}`) }] : [];
  }));
}

function distribution(pool: ComparisonItem[], rows: Planned[], view: View) {
  const byItem = groupBy(rows, row => row.item);
  const { ratings, items, draws, shares } = weightedShares(pool.map(item =>
    ({ draws: item.draws.length, counts: histogram(ratingsOf(byItem.get(item) ?? [], view)) })));
  return {
    rated_responses: ratings, covered_items: items, covered_draws: draws,
    pool_draws: sum(pool.map(item => item.draws.length)), ...shares,
  };
}

/** Compares the two conditions within each pair, which a participant saw one after the other. */
function contrast(rows: Planned[], view: View) {
  const byCondition = (condition: string) => rows.filter(row => row.item.condition === condition).map(row => ratingOf(row, view));
  const candidates = byCondition("candidate");
  const differences = byCondition("baseline").flatMap((baseline, pair) => {
    const candidate = candidates[pair];
    return baseline === null || candidate === null ? [] : [candidate - baseline];
  });
  return {
    complete_pairs: differences.length,
    incomplete_pairs: candidates.length - differences.length,
    mean_candidate_minus_baseline: differences.length ? sum(differences) / differences.length : null,
  };
}

export function buildComparisonReport(data: ComparisonExport) {
  validateComparisonExport(data);
  const { comparison, plan } = data;
  const { registration, items } = comparison;
  const planned = plannedWords(data);
  const byItem = groupBy(planned, row => row.item);
  const strata = registration.strata.map(stratum => stratum.id);
  const groups = CONDITIONS.flatMap(condition => [null, ...strata].map(stratum => {
    const includes = (item: ComparisonItem) => item.condition === condition && (stratum === null || item.stratum === stratum);
    const pool = items.filter(includes), rows = planned.filter(row => includes(row.item));
    const received = rows.filter(row => row.response).length, rated = ratingsOf(rows, "all").length;
    return {
      condition, stratum, pool_items: pool.length, assignments: rows.length, received_responses: received,
      missing_responses: rows.length - received, skipped: received - rated, familiar: rated - ratingsOf(rows, "unfamiliar").length,
      rated, all: distribution(pool, rows, "all"), unfamiliar: distribution(pool, rows, "unfamiliar"),
    };
  }));
  const participant_contrasts = registration.participant_slots.flatMap(participant => strata.map(stratum => {
    const rows = planned.filter(row => row.participant === participant && row.item.stratum === stratum);
    return {
      participant_slot: participant, stratum, planned_pairs: rows.length / 2,
      all: contrast(rows, "all"), unfamiliar: contrast(rows, "unfamiliar"),
    };
  }));
  const positions = groupBy(planned, ({ item, presentation }) => `${item.condition}:${item.stratum}:${presentation}`);
  const position_coverage = [...positions.values()].map(rows => {
    const [{ item: { condition, stratum }, presentation }] = rows;
    const rated = ratingsOf(rows, "all").length, missing = rows.filter(row => !row.response).length;
    return {
      condition, stratum, presentation_position: presentation,
      assigned: rows.length, rated, skipped: rows.length - rated - missing, missing,
    };
  });
  return {
    version: "written-comparison-report-v1", comparison_digest: comparison.digest, plan_digest: plan.digest,
    purpose: registration.purpose, participant_slots: registration.participant_slots.length, verified_distinct_people: null,
    groups, participant_contrasts, position_coverage,
    item_coverage: items.map(item => ({
      item_id: item.id, condition: item.condition, stratum: item.stratum, spelling: item.spelling,
      original_draws: item.draws.length, ratings: ratingsOf(byItem.get(item) ?? [], "all").length,
    })),
    scope: "Descriptive frozen-cohort item/draw-weighted score distributions and within-slot paired contrasts only. Slots are not verified people; synthetic fixtures are not human observations. Missing/skipped/familiar responses remain explicit. No population confidence interval or speaker-preference proof.",
  };
}
