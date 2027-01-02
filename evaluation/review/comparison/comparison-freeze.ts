import { RUBRIC } from "../protocol.js";
import { groupBy, morphology } from "../report.js";
import { compareStrings, digest, validateSnapshot } from "../snapshot-data.js";
import type { Sample, Snapshot } from "../model.js";
import type {
  ComparisonRegistration, Condition, EnrollmentRoster, WrittenComparison, WrittenInferenceProtocol, WrittenStratum,
} from "./comparison-model.js";

export const CONDITIONS: Condition[] = ["baseline", "candidate"];
const MORPHOLOGY = ["bare", "prefixed", "suffixed", "prefixed-and-suffixed", "applied-unspecified"];

const isWhole = (value: number, least: number, most = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= least && value <= most;
const isRange = ([low, high]: [number, number]) => isWhole(low, 1) && isWhole(high, low);
const isText = (value: string) => typeof value === "string" && value.trim() !== "";
const areUnique = (values: string[]) => new Set(values).size === values.length;
const areNames = (values: string[]) => areUnique(values) && values.every(value => /^[a-z0-9][a-z0-9-]{0,79}$/.test(value));
const areHashes = (values: string[]) => areUnique(values) && values.every(value => /^[a-f0-9]{64}$/.test(value));

/** Checks a file that the owner wrote, and names every rule that it breaks. */
function check(subject: string, rules: Record<string, boolean>): void {
  const broken = Object.keys(rules).filter(rule => !rules[rule]);
  if (broken.length) throw new Error(`Invalid ${subject}: ${broken.join("; ")}.`);
}

export function validateInferenceProtocol(protocol: WrittenInferenceProtocol): void {
  check("inference protocol", {
    "the version must be written-crossed-bootstrap-v2": protocol.version === "written-crossed-bootstrap-v2",
    "the metric must be share-4-5": protocol.metric === "share-4-5",
    "the cohort must be all-ratings or unfamiliar-only": ["all-ratings", "unfamiliar-only"].includes(protocol.cohort),
    "the seed must be a 32-bit whole number": isWhole(protocol.seed, 0, 0xffffffff),
    "at least two replicates are needed": isWhole(protocol.replicates, 2),
    "the confidence must lie between 0 and 1": protocol.confidence > 0 && protocol.confidence < 1,
    "at least two participants are needed": isWhole(protocol.minimum_rated_participants, 2),
    "at least two spellings are needed": isWhole(protocol.minimum_spellings_per_condition, 2),
    "the draw coverage must be above 0 and at most 1": protocol.minimum_draw_coverage > 0 && protocol.minimum_draw_coverage <= 1,
    "every assumption must be written down":
      [protocol.participant_sampling_assumption, protocol.spelling_sampling_assumption, protocol.missingness_assumption].every(isText),
  });
}

function validateRegistration(registration: ComparisonRegistration): void {
  const { participant_slots: slots, strata, session_length } = registration;
  check("written comparison registration", {
    "the version must be written-comparison-v1": registration.version === "written-comparison-v1",
    "the purpose must be human-study or development-fixture": ["human-study", "development-fixture"].includes(registration.purpose),
    "the selection and population must be described": [registration.candidate_selection, registration.population].every(isText),
    "the study, participants and strata need distinct lowercase names":
      areNames([registration.study_id]) && areNames(slots) && areNames(strata.map(stratum => stratum.id)),
    "the seed must be a 32-bit whole number": isWhole(registration.assignment_seed, 0, 0xffffffff),
    "at least one pair per stratum is needed": isWhole(registration.pairs_per_stratum, 1),
    "the session length must be even, from 2 to 20": isWhole(session_length, 2, 20) && session_length % 2 === 0,
    "an even number of participants is needed": isWhole(slots.length, 2) && slots.length % 2 === 0,
    "each stratum needs ranges of lengths and syllables and known morphology": strata.length > 0 && strata.every(stratum =>
      isRange(stratum.lengths) && isRange(stratum.syllables) && areUnique(stratum.morphology)
      && stratum.morphology.every(value => MORPHOLOGY.includes(value))),
  });
  if (registration.inference) validateInferenceProtocol(registration.inference);
}

/** A human study needs a roster. Any roster must give every planned slot its own person and record. */
export function validateEnrollment({ digest: comparison_digest, registration }: WrittenComparison, roster?: EnrollmentRoster | null): void {
  if (!roster) {
    if (registration.purpose === "human-study") throw new Error("A human study requires its owner-attested enrollment roster.");
    return;
  }
  const { digest: hash, ...content } = roster;
  const { entries } = roster;
  check("enrollment roster", {
    "the version must be written-enrollment-v1": roster.version === "written-enrollment-v1",
    "it belongs to another comparison": roster.comparison_digest === comparison_digest,
    "its content changed": hash === digest(content),
    "the verification method must be described": isText(roster.verification_method),
    "it must name every planned slot once":
      digest(entries.map(entry => entry.participant_slot).sort()) === digest([...registration.participant_slots].sort()),
    "people need distinct lowercase names": areNames(entries.map(entry => entry.person_key)),
    "people need distinct verification records": areHashes(entries.map(entry => entry.verification_record_sha256)),
  });
}

function validateCondition(snapshot: Snapshot, purpose: ComparisonRegistration["purpose"]): void {
  validateSnapshot(snapshot);
  const { rubric, generator } = snapshot.manifest;
  if (rubric.version !== RUBRIC.version) throw new Error("Comparison requires the unchanged written-v2 rubric.");
  if (purpose === "human-study" && (generator.dirty || !/^[a-f0-9]{40}$/.test(generator.commit)))
    throw new Error("Human-study conditions require committed generator sources.");
}

const isWithin = (value: number, [low, high]: [number, number]) => value >= low && value <= high;
const belongsTo = (sample: Sample, stratum: WrittenStratum) =>
  isWithin(sample.spelling.length, stratum.lengths) && isWithin(sample.word.syllables.length, stratum.syllables)
  && stratum.morphology.includes(morphology(sample));

/** Groups every draw of both conditions by spelling and stratum. A draw outside the declared strata is an error. */
export function freezeComparison(registration: ComparisonRegistration, conditions: Record<Condition, Snapshot>): WrittenComparison {
  validateRegistration(registration);
  const draws = CONDITIONS.flatMap(condition => {
    validateCondition(conditions[condition], registration.purpose);
    return conditions[condition].samples.map(sample => {
      const strata = registration.strata.filter(stratum => belongsTo(sample, stratum));
      if (strata.length !== 1)
        throw new Error(`Draw ${condition}/${sample.draw_index} must belong to exactly one declared stratum; no filtering is allowed.`);
      return { spelling: sample.spelling, draw: { condition, stratum: strata[0].id, sample_id: sample.id, draw_index: sample.draw_index } };
    });
  });
  const seed = digest({ registration, conditions });
  const items = [...groupBy(draws, ({ spelling, draw }) => digest([draw.condition, draw.stratum, spelling]))].map(([key, group]) => {
    const [{ spelling, draw: { condition, stratum } }] = group;
    return { id: digest([seed, key]), condition, stratum, spelling, draws: group.map(({ draw }) => draw) };
  });
  const content = { registration, conditions, items: items.sort((a, b) => compareStrings(a.id, b.id)) };
  return { ...content, digest: digest(content) };
}

export function validateComparison(comparison: WrittenComparison): void {
  if (digest(comparison) !== digest(freezeComparison(comparison.registration, comparison.conditions)))
    throw new Error("Comparison content or digest changed.");
}
