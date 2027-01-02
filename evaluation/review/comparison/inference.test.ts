import { describe, expect, it } from "vitest";
import { fixtureComparison } from "../fixtures.js";
import { digest } from "../snapshot-data.js";
import { allocateComparison } from "./comparison-allocation.js";
import {
  freezeComparison,
  validateEnrollment,
  validateInferenceProtocol,
} from "./comparison-freeze.js";
import {
  inferWrittenComparison,
  percentile,
  prepareInference,
  weightedCondition,
} from "./comparison-inference.js";
import type {
  ComparisonExport,
  Condition,
  EnrollmentRoster,
  WrittenInferenceProtocol,
} from "./comparison-model.js";
import type { PreparedInference } from "./comparison-inference.js";

function protocol(): WrittenInferenceProtocol {
  return {
    version: "written-crossed-bootstrap-v2",
    metric: "share-4-5",
    cohort: "all-ratings",
    seed: 20261002,
    replicates: 40,
    confidence: 0.95,
    minimum_rated_participants: 2,
    minimum_spellings_per_condition: 2,
    minimum_draw_coverage: 0.01,
    participant_sampling_assumption:
      "Synthetic people only: no population inference.",
    spelling_sampling_assumption:
      "Synthetic spelling pool only: arithmetic validation.",
    missingness_assumption: "Fixture missingness, never real attrition.",
  };
}
function buildFixture(): ComparisonExport {
  const comparison = fixtureComparison({
    session_length: 4,
    participant_slots: Array.from({ length: 8 }, (_, index) => `p${index}`),
    inference: protocol(),
  });
  const plan = allocateComparison(comparison);
  const responses = plan.sessions.flatMap((session, index) =>
    session.item_ids.map((item_id, position) => ({
      id: `r${index}-${position}`,
      session_id: session.id,
      position,
      item_id,
      answer: {
        status: "rated" as const,
        rating: 1 + ((index + position) % 5),
        familiar: (index + position) % 7 === 0,
      },
    })),
  );
  return {
    version: "written-comparison-export-v1",
    comparison,
    plan,
    responses,
  };
}
/** Built once, because each build takes 80 ms. Every caller gets its own copy to change. */
const FIXTURE = buildFixture();
const fixture = () => structuredClone(FIXTURE);
function roster(data: ComparisonExport): EnrollmentRoster {
  const content = {
    version: "written-enrollment-v1" as const,
    comparison_digest: data.comparison.digest,
    verification_method: "Synthetic roster fixture, no actual people.",
    entries: data.comparison.registration.participant_slots.map(
      (participant_slot, index) => ({
        participant_slot,
        person_key: `person-${index}`,
        verification_record_sha256: digest(["fixture", index]),
      }),
    ),
  };
  return { ...content, digest: digest(content) };
}

/** An item with a rating, favorable or not, from each of the numbered participants. */
function item(
  condition: Condition, spelling: number, draws: number, ...ratings: [participant: number, favorable: 0 | 1][]
): PreparedInference["items"][number] {
  return {
    id: `${condition}-${spelling}`, condition, stratum: "all", spelling, draws,
    ratings: ratings.map(([participant, favorable]) => ({ participant, favorable })),
  };
}
const prepare = (participants: string[], spellings: string[], items: PreparedInference["items"]): PreparedInference =>
  ({ identity_basis: "development-fixture", factors: { participants, spellings }, items });
const share = (prepared: PreparedInference, participants: number[], spellings: number[], condition: Condition = "baseline") =>
  weightedCondition(prepared, { participants, spellings }, condition, null).share_4_5;

describe("crossed participant/spelling weighting", () => {
  it("uses fixed eligible-rating counts and preserves original draw multiplicity", () => {
    const prepared = prepare(["a", "b", "c"], ["x", "y", "z"], [
      item("baseline", 0, 2, [0, 1], [1, 0]),
      item("baseline", 1, 1, [2, 0]),
      item("candidate", 0, 1, [2, 1]),
      item("candidate", 2, 1, [0, 1]),
    ]);
    expect(share(prepared, [1, 1, 1], [1, 1, 1])).toBeCloseTo(1 / 3);
    expect(share(prepared, [3, 1, 2], [2, 1, 1])).toBeCloseTo(0.6);
    expect(share(prepared, [3, 1, 2], [2, 1, 1], "candidate")).toBe(1);
    expect(() => share(prepared, [3, 0, 2], [2, 1, 1])).toThrow();
    expect(() => share(prepared, [3, 1, 2], [2, 1])).toThrow();
    expect(() => share(prepared, [Infinity, 1, 2], [2, 1, 1])).toThrow();
  });
  it("rescales factor axes without changing finite extreme-weight favorable shares", () => {
    const prepared = prepare(["reader"], ["word"], [item("baseline", 0, 2, [0, 1])]);
    expect(share(prepared, [Number.MAX_VALUE], [1])).toBe(1);
    expect(share(prepared, [Number.MIN_VALUE], [Number.MIN_VALUE])).toBe(1);
  });
  it("keeps reader uncertainty when each item has only one eligible rating", () => {
    const prepared = prepare(["reader-a", "reader-b"], ["word-a", "word-b"], [
      item("baseline", 0, 1, [0, 1]),
      item("baseline", 1, 1, [1, 0]),
    ]);
    expect(share(prepared, [1, 1], [1, 1])).toBe(0.5);
    expect(share(prepared, [3, 1], [1, 1])).toBe(0.75);
    expect(share(prepared, [Number.MAX_VALUE, Number.MAX_VALUE], [1, 1])).toBe(0.5);
    expect(() => share(prepared, [Number.MAX_VALUE, Number.MIN_VALUE], [1, 1])).toThrow("representable");
  });
  it("uses one global factor for a spelling shared across conditions", () => {
    const data = fixture(),
      prepared = prepareInference(data);
    expect(
      prepared.factors.spellings.filter((value) => value === "same"),
    ).toHaveLength(1);
    const shared = prepared.items.filter(
      (item) =>
        item.id ===
        data.comparison.items.find(
          (value) =>
            value.spelling === "same" && value.condition === item.condition,
        )?.id,
    );
    expect(shared).toHaveLength(2);
    expect(shared[0].spelling).toBe(shared[1].spelling);
  });
  it("retains deterministic full bootstrap values and every integer-bin hash", () => {
    const data = fixture(),
      first = inferWrittenComparison(data);
    expect(inferWrittenComparison(data)).toEqual(first);
    expect(first.purpose).toBe("development-fixture");
    expect(first.rng_integer_bin_hashes).toHaveLength(40);
    expect(first.rng_draws).toBe(
      40 * (first.factors.participants.length + first.factors.spellings.length),
    );
    expect(
      first.results.every((context) => context.replicates.length === 40),
    ).toBe(true);
  });
  it("keeps absent scores null and withholds rather than retries unavailable intervals", () => {
    const data = fixture();
    data.responses = [];
    const result = inferWrittenComparison(data);
    for (const context of result.results) {
      expect(context.point.candidate_minus_baseline).toBeNull();
      expect(context.interval).toBeNull();
      expect(context.unavailable_replicates).toBe(40);
      expect(context.valid_replicates).toBe(0);
    }
    expect(result.rng_integer_bin_hashes).toHaveLength(40);
  });
  it("excludes familiarity only under the frozen cohort rule and retains skipped/missing items", () => {
    const data = fixture();
    const configuration = structuredClone(data.comparison.registration);
    configuration.inference!.cohort = "unfamiliar-only";
    const comparison = freezeComparison(
        configuration,
        data.comparison.conditions,
      ),
      plan = allocateComparison(comparison);
    const unfamiliar: ComparisonExport = {
      ...data,
      comparison,
      plan,
      responses: plan.sessions.flatMap((session) =>
        session.item_ids.map((item_id, position) => ({
          id: `${session.id}-${position}`,
          session_id: session.id,
          position,
          item_id,
          answer: { status: "rated" as const, rating: 5, familiar: true },
        })),
      ),
    };
    expect(
      inferWrittenComparison(unfamiliar).results[0].point
        .candidate_minus_baseline,
    ).toBeNull();
    data.responses[0].answer = { status: "rated", rating: 5, familiar: false };
    const prepared = prepareInference(data);
    expect(
      prepared.items.reduce((sum, item) => sum + item.ratings.length, 0),
    ).toBe(data.responses.length);
  });
});

describe("preregistered inference and enrollment bindings", () => {
  it("rejects a missing or invalid inference protocol", () => {
    const data = fixture();
    delete data.comparison.registration.inference;
    expect(() => inferWrittenComparison(data)).toThrow(
      "Freeze an inference protocol",
    );
    for (const invalid of [
      { ...protocol(), confidence: 1 },
      { ...protocol(), replicates: 0 },
      { ...protocol(), missingness_assumption: "" },
    ]) {
      expect(() => validateInferenceProtocol(invalid)).toThrow();
    }
  });
  it("rejects duplicate people/slots/verification records, foreign or incomplete rosters and changed content", () => {
    const data = fixture(),
      valid = roster(data);
    validateEnrollment(data.comparison, valid);
    for (const mutate of [
      (value: EnrollmentRoster) => {
        value.entries[1].person_key = value.entries[0].person_key;
      },
      (value: EnrollmentRoster) => {
        value.entries[1].participant_slot = value.entries[0].participant_slot;
      },
      (value: EnrollmentRoster) => {
        value.entries[1].verification_record_sha256 =
          value.entries[0].verification_record_sha256;
      },
      (value: EnrollmentRoster) => {
        value.entries.pop();
      },
      (value: EnrollmentRoster) => {
        value.comparison_digest = "foreign";
      },
      (value: EnrollmentRoster) => {
        value.verification_method = "changed";
      },
    ]) {
      const value = structuredClone(valid);
      mutate(value);
      expect(() => validateEnrollment(data.comparison, value)).toThrow();
    }
    const prepared = prepareInference(data, valid);
    expect(prepared.identity_basis).toBe("owner-attested-enrollment");
    expect(prepared.factors.participants).toEqual(
      valid.entries.map((entry) => entry.person_key).sort(),
    );
  });
  it("uses the declared linear percentile rule without mutating replicate values", () => {
    const values = [1, 0, 0.5];
    expect(percentile(values, 0.25)).toBe(0.25);
    expect(values).toEqual([1, 0, 0.5]);
    expect(percentile(values, 0)).toBe(0);
    expect(percentile(values, 1)).toBe(1);
    expect(() => percentile([], 0.5)).toThrow();
    expect(() => percentile([NaN], 0.5)).toThrow();
  });
});
