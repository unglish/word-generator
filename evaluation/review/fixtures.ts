import { generateWord } from "../../src/index.js";
import { digest, sealSnapshot } from "./snapshot-data.js";
import { RUBRIC } from "./protocol.js";
import type { Answer } from "./protocol.js";
import { freezeComparison } from "./comparison/comparison-freeze.js";
import type { ComparisonRegistration, WrittenComparison, WrittenStratum } from "./comparison/comparison-model.js";
import type { ReviewExport, Snapshot } from "./model.js";

export function fixtureSnapshot(id = "test-study", spellings = ["blim", "blim", "sproke", "thindle"], sessionLength = 3): Snapshot {
  const word = generateWord({ seed: 42, trace: true });
  return sealSnapshot({
    schema_version: 1,
    study_id: id,
    rubric: RUBRIC,
    session_length: sessionLength,
    sample_count: spellings.length,
    options: { seed: 42, morphology: true, trace: true },
    effective_config: {},
    generator: {
      package_version: "test", commit: "synthetic-fixture", dirty: false, source_digest: digest([]), source_files: [], patch: "",
    },
  }, spellings.map(spelling => ({ ...structuredClone(word), written: { clean: spelling, hyphenated: spelling } })));
}

export function fixtureStratum(id: string, lengths: [number, number]): WrittenStratum {
  return {
    id,
    lengths,
    syllables: [1, 10],
    morphology: ["bare", "prefixed", "suffixed", "prefixed-and-suffixed", "applied-unspecified"],
  };
}

export function fixtureRegistration(overrides: Partial<ComparisonRegistration> = {}): ComparisonRegistration {
  return {
    version: "written-comparison-v1",
    study_id: "fixture-comparison",
    purpose: "development-fixture",
    candidate_selection: "Synthetic fixtures, never human stimuli or outcome evidence.",
    population: "No participants: test slots only.",
    assignment_seed: 42,
    pairs_per_stratum: 2,
    session_length: 2,
    participant_slots: ["p0", "p1", "p2", "p3"],
    strata: [fixtureStratum("all", [1, 100])],
    ...overrides,
  };
}

export function fixtureComparison(overrides?: Partial<ComparisonRegistration>): WrittenComparison {
  return freezeComparison(fixtureRegistration(overrides), {
    baseline: fixtureSnapshot("fixture-baseline", ["same", "basea", "baseb", "basec", "basec"]),
    candidate: fixtureSnapshot("fixture-candidate", ["same", "canda", "candb", "candc"]),
  });
}

/** Three sessions of the same three words: one finished, two with words still unanswered. */
export function fixtureExport(): ReviewExport {
  const { manifest, digest: hash, samples } = fixtureSnapshot();
  const study_id = manifest.study_id;
  const time = "2026-09-04T12:00:00.000Z";
  const assignments = [samples[0].id, samples[2].id, samples[3].id];
  const rated = (rating: number, familiar = false): Answer => ({ status: "rated", rating, familiar });
  const response = (id: string, session_id: string, position: number, answer: Answer) =>
    ({ id, session_id, position, sample_id: assignments[position], ...answer, received_at: time });
  return {
    schema_version: 1,
    exported_at: time,
    study: { id: study_id, manifest, digest: hash, session_length: 3, enrollment_open: true },
    samples,
    sessions: ["s1", "s2", "s3"].map(id => ({ id, study_id, assignments: [...assignments], created_at: time, completed_at: null })),
    responses: [
      response("r1", "s1", 0, rated(5)),
      response("r2", "s2", 0, rated(1, true)),
      response("r3", "s1", 1, rated(4)),
      response("r4", "s2", 1, rated(4)),
      response("r5", "s3", 1, rated(4)),
      response("r6", "s1", 2, { status: "skipped", rating: null, familiar: null }),
    ],
  };
}
