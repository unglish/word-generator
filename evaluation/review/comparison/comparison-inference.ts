import { createSeededRng } from "../../../src/index.js";
import { groupBy, sum } from "../report.js";
import { compareStrings, digest } from "../snapshot-data.js";
import { validateComparisonExport } from "./comparison-report.js";
import { CONDITIONS, validateEnrollment } from "./comparison-freeze.js";
import type { ComparisonExport, Condition, EnrollmentRoster, WrittenInferenceProtocol } from "./comparison-model.js";

/** The people and spellings that ratings share. Ratings and items name them by their index. */
export interface CrossedFactors { participants: string[]; spellings: string[] }
export interface CrossedWeights { participants: number[]; spellings: number[] }
interface AnalysisItem {
  id: string;
  condition: Condition;
  stratum: string;
  spelling: number;
  draws: number;
  ratings: { participant: number; favorable: 0 | 1 }[];
}
export interface PreparedInference {
  factors: CrossedFactors;
  items: AnalysisItem[];
  identity_basis: "development-fixture" | "owner-attested-enrollment";
}

const indexed = (values: string[]) => new Map(values.map((value, index) => [value, index]));

function frozenProtocol({ comparison }: ComparisonExport): WrittenInferenceProtocol {
  const { inference } = comparison.registration;
  if (!inference) throw new Error("Freeze an inference protocol before collecting observations.");
  return inference;
}

export function prepareInference(data: ComparisonExport, roster?: EnrollmentRoster): PreparedInference {
  const { cohort } = frozenProtocol(data);
  validateComparisonExport(data);
  validateEnrollment(data.comparison, roster);
  const { items, registration } = data.comparison;
  const people = new Map(roster
    ? roster.entries.map(entry => [entry.participant_slot, entry.person_key])
    : registration.participant_slots.map(slot => [slot, slot]));
  const participants = [...people.values()].sort(compareStrings);
  const spellings = [...new Set(items.map(item => item.spelling))].sort(compareStrings);
  const personIndex = indexed(participants), spellingIndex = indexed(spellings);
  const sessionPerson = new Map(data.plan.sessions.map(session =>
    [session.id, personIndex.get(people.get(session.participant_slot) ?? "") ?? -1]));
  const ratings = groupBy(data.responses.flatMap(({ session_id, item_id, answer }) => {
    if (answer.status !== "rated" || (cohort === "unfamiliar-only" && answer.familiar)) return [];
    const favorable: 0 | 1 = answer.rating >= 4 ? 1 : 0;
    return [{ item_id, rating: { participant: sessionPerson.get(session_id) ?? -1, favorable } }];
  }), ({ item_id }) => item_id);
  return {
    factors: { participants, spellings },
    identity_basis: roster ? "owner-attested-enrollment" : "development-fixture",
    items: items.map(({ id, condition, stratum, spelling, draws }) => ({
      id, condition, stratum, spelling: spellingIndex.get(spelling) ?? -1, draws: draws.length,
      ratings: (ratings.get(id) ?? []).map(({ rating }) => rating),
    })),
  };
}

/** Divides by the largest weight, which cancels out of every share and keeps sums from overflowing. */
function scale(weights: number[], factor: string[]): number[] {
  const largest = Math.max(...weights);
  const scaled = weights.map(weight => weight / largest);
  if (scaled.length !== factor.length || !scaled.every(weight => weight > 0))
    throw new Error("Every participant and spelling needs one positive weight, representable after scaling.");
  return scaled;
}
const scaleWeights = ({ participants, spellings }: CrossedWeights, factors: CrossedFactors): CrossedWeights =>
  ({ participants: scale(participants, factors.participants), spellings: scale(spellings, factors.spellings) });

/** The weighted share of ratings 4 and 5. An item's ratings split its original draws between them. */
function conditionShare(items: AnalysisItem[], weights: CrossedWeights) {
  const rated = items.filter(item => item.ratings.length);
  const observations = rated.flatMap(item => item.ratings.map(({ participant, favorable }) => ({
    favorable, mass: item.draws / item.ratings.length * weights.spellings[item.spelling] * weights.participants[participant],
  })));
  const covered = sum(rated.map(item => item.draws)), pool = sum(items.map(item => item.draws));
  return {
    share_4_5: observations.length ? sum(observations.map(o => o.mass * o.favorable)) / sum(observations.map(o => o.mass)) : null,
    covered_draws: covered,
    pool_draws: pool,
    draw_coverage: pool ? covered / pool : 0,
    rated_participants: new Set(rated.flatMap(item => item.ratings.map(rating => rating.participant))).size,
    rated_spellings: new Set(rated.map(item => item.spelling)).size,
  };
}

const select = (items: AnalysisItem[], condition: Condition, stratum: string | null) =>
  items.filter(item => item.condition === condition && (stratum === null || item.stratum === stratum));

export function weightedCondition({ items, factors }: PreparedInference, weights: CrossedWeights, condition: Condition, stratum: string | null) {
  return conditionShare(select(items, condition, stratum), scaleWeights(weights, factors));
}

function estimate(items: AnalysisItem[], weights: CrossedWeights, stratum: string | null) {
  const baseline = conditionShare(select(items, "baseline", stratum), weights);
  const candidate = conditionShare(select(items, "candidate", stratum), weights);
  const [from, to] = [baseline.share_4_5, candidate.share_4_5];
  return { baseline, candidate, candidate_minus_baseline: from === null || to === null ? null : to - from };
}

/** Interpolates linearly between the two nearest sorted values. */
export function percentile(values: number[], probability: number): number {
  if (!values.length || !values.every(Number.isFinite)) throw new Error("Invalid percentile input.");
  const sorted = [...values].sort((a, b) => a - b);
  const index = probability * (sorted.length - 1);
  const lower = sorted[Math.floor(index)];
  return lower + (index - Math.floor(index)) * (sorted[Math.ceil(index)] - lower);
}

function withholdingReasons(point: ReturnType<typeof estimate>, protocol: WrittenInferenceProtocol): string[] {
  return CONDITIONS.flatMap(condition => {
    const { rated_participants, rated_spellings, draw_coverage } = point[condition];
    return [
      rated_participants < protocol.minimum_rated_participants ? `${condition}: insufficient rated participants` : [],
      rated_spellings < protocol.minimum_spellings_per_condition ? `${condition}: insufficient rated spellings` : [],
      draw_coverage < protocol.minimum_draw_coverage ? `${condition}: insufficient covered draws` : [],
    ].flat();
  });
}

/** Draws one exponential weight for each person and spelling, and keeps a hash of the random numbers used. */
function drawWeights(rand: () => number, { participants, spellings }: CrossedFactors) {
  const bins = [...participants, ...spellings].map(() => Math.floor(rand() * 2 ** 32));
  const weights = bins.map(bin => -Math.log((bin + 0.5) / 2 ** 32));
  return { hash: digest(bins), participants: weights.slice(0, participants.length), spellings: weights.slice(participants.length) };
}

export function inferWrittenComparison(data: ComparisonExport, roster?: EnrollmentRoster) {
  const { comparison, plan } = data;
  const protocol = frozenProtocol(data);
  const { factors, items, identity_basis } = prepareInference(data, roster);
  const unit = { participants: factors.participants.map(() => 1), spellings: factors.spellings.map(() => 1) };
  const rand = createSeededRng(protocol.seed);
  const draws = Array.from({ length: protocol.replicates }, () => drawWeights(rand, factors));
  const weights = draws.map(draw => scaleWeights(draw, factors));
  const tail = (1 - protocol.confidence) / 2;
  const results = [null, ...comparison.registration.strata.map(stratum => stratum.id)].map(stratum => {
    const point = estimate(items, unit, stratum);
    const replicates = weights.map(weight => estimate(items, weight, stratum).candidate_minus_baseline);
    const values = replicates.flatMap(value => value ?? []);
    const unavailable = replicates.length - values.length;
    const reasons = [...withholdingReasons(point, protocol), ...unavailable ? ["unavailable bootstrap replicates retained"] : []];
    return {
      stratum,
      primary: stratum === null,
      point,
      interval_withheld_reasons: reasons,
      interval: reasons.length ? null : [percentile(values, tail), percentile(values, 1 - tail)],
      valid_replicates: values.length,
      unavailable_replicates: unavailable,
      replicates,
    };
  });
  return {
    version: "written-crossed-inference-v2",
    comparison_digest: comparison.digest,
    plan_digest: plan.digest,
    export_digest: digest(data),
    protocol,
    protocol_digest: digest(protocol),
    enrollment_digest: roster?.digest ?? null,
    identity_basis,
    purpose: comparison.registration.purpose,
    factors,
    rng_integer_bin_hashes: draws.map(draw => draw.hash),
    rng_draws: protocol.replicates * (factors.participants.length + factors.spellings.length),
    results,
    method: "Independent positive exponential factor weights, shared across conditions/strata for the same person and spelling; observation weights equal original draws divided by fixed eligible rating count, times person and spelling factors; factor axes rescaled by their maxima without changing the ratio; linear interpolated percentile endpoints.",
    scope: "Approximate crossed-factor stability intervals under registered assumptions, conditional on observed missingness. Weighted ratio/percentile calibration is an engineering extension, not established by the cited mean-variance theorem. No correction for informative missingness, independent identity proof, population-generalization guarantee or automatic promotion. Stratum intervals are exploratory and unadjusted for multiplicity; development fixtures are not human ratings.",
  };
}
