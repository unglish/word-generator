import type { morphology } from "../report.js";
import type { Answer } from "../protocol.js";
import type { allocateComparison } from "./comparison-allocation.js";
import type { freezeComparison } from "./comparison-freeze.js";

export type Condition = "baseline" | "candidate";
export interface WrittenStratum {
  id: string;
  lengths: [number, number];
  syllables: [number, number];
  morphology: ReturnType<typeof morphology>[];
}
export interface WrittenInferenceProtocol {
  version: "written-crossed-bootstrap-v2";
  metric: "share-4-5";
  cohort: "all-ratings" | "unfamiliar-only";
  seed: number;
  replicates: number;
  confidence: number;
  minimum_rated_participants: number;
  minimum_spellings_per_condition: number;
  minimum_draw_coverage: number;
  participant_sampling_assumption: string;
  spelling_sampling_assumption: string;
  missingness_assumption: string;
}
export interface ComparisonRegistration {
  version: "written-comparison-v1";
  study_id: string;
  purpose: "human-study" | "development-fixture";
  candidate_selection: string;
  population: string;
  assignment_seed: number;
  pairs_per_stratum: number;
  session_length: number;
  participant_slots: string[];
  strata: WrittenStratum[];
  inference?: WrittenInferenceProtocol;
}
export type WrittenComparison = ReturnType<typeof freezeComparison>;
/** A spelling in one condition and stratum, with every draw that gave it. */
export type ComparisonItem = WrittenComparison["items"][number];
export type ComparisonPlan = ReturnType<typeof allocateComparison>;
export interface ComparisonResponse { id: string; session_id: string; position: number; item_id: string; answer: Answer }
export interface ComparisonExport {
  version: "written-comparison-export-v1";
  comparison: WrittenComparison;
  plan: ComparisonPlan;
  responses: ComparisonResponse[];
}
/** The owner's word for which person holds each slot. */
export interface EnrollmentRoster {
  version: "written-enrollment-v1";
  comparison_digest: string;
  verification_method: string;
  entries: { participant_slot: string; person_key: string; verification_record_sha256: string }[];
  digest: string;
}
