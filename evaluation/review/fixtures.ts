import { generateWord } from "../../src/index.js";
import { digest } from "./snapshot-data.js";
import { RUBRIC } from "./protocol.js";
import { freezeComparison } from "./comparison/comparison-freeze.js";
import type {
  ComparisonRegistration,
  WrittenComparison,
  WrittenStratum,
} from "./comparison/comparison-model.js";
import type { Manifest, ReviewExport, Snapshot } from "./model.js";

export function fixtureSnapshot(
  id = "test-study",
  spellings = ["blim", "blim", "sproke", "thindle"],
  sessionLength = 3,
): Snapshot {
  const manifest: Manifest = {
    schema_version: 1,
    study_id: id,
    rubric: RUBRIC,
    session_length: sessionLength,
    sample_count: spellings.length,
    options: { seed: 42, morphology: true, trace: true },
    effective_config: {},
    generator: {
      package_version: "test",
      commit: "synthetic-fixture",
      dirty: false,
      source_digest: digest([]),
      source_files: [],
      patch: "",
    },
  };
  const base = generateWord({ seed: 42, trace: true });
  const words = spellings.map((spelling) => ({
    ...structuredClone(base),
    written: { clean: spelling, hyphenated: spelling },
  }));
  const hash = digest({ manifest, words });
  return {
    manifest,
    digest: hash,
    samples: words.map((word, draw_index) => ({
      id: digest([hash, draw_index]),
      study_id: id,
      draw_index,
      spelling: word.written.clean,
      word,
    })),
  };
}

export function fixtureStratum(
  id: string,
  lengths: [number, number],
): WrittenStratum {
  return {
    id,
    lengths,
    syllables: [1, 10],
    morphology: [
      "bare",
      "prefixed",
      "suffixed",
      "prefixed-and-suffixed",
      "applied-unspecified",
    ],
  };
}

export function fixtureRegistration(
  overrides: Partial<ComparisonRegistration> = {},
): ComparisonRegistration {
  return {
    version: "written-comparison-v1",
    study_id: "fixture-comparison",
    purpose: "development-fixture",
    candidate_selection:
      "Synthetic fixtures, never human stimuli or outcome evidence.",
    population: "No participants: test slots only.",
    assignment_seed: 42,
    pairs_per_stratum: 2,
    session_length: 2,
    participant_slots: ["p0", "p1", "p2", "p3"],
    strata: [fixtureStratum("all", [1, 100])],
    ...overrides,
  };
}

export function fixtureComparison(
  overrides?: Partial<ComparisonRegistration>,
): WrittenComparison {
  const words = (id: string, spellings: string) =>
    fixtureSnapshot(id, spellings.split(" "));
  return freezeComparison(fixtureRegistration(overrides), {
    baseline: words("fixture-baseline", "same basea baseb basec basec"),
    candidate: words("fixture-candidate", "same canda candb candc"),
  });
}

export function fixtureExport(): ReviewExport {
  const snapshot = fixtureSnapshot();
  const [a, , b, c] = snapshot.samples;
  const timestamp = "2026-09-04T12:00:00.000Z";
  const sessions = ["s1", "s2", "s3"].map((id) => ({
    id,
    study_id: snapshot.manifest.study_id,
    assignments: [a.id, b.id, c.id],
    created_at: timestamp,
    completed_at: null,
  }));
  return {
    schema_version: 1,
    exported_at: timestamp,
    study: {
      id: snapshot.manifest.study_id,
      manifest: snapshot.manifest,
      digest: snapshot.digest,
      session_length: 3,
      enrollment_open: true,
    },
    samples: snapshot.samples,
    sessions,
    responses: [
      {
        id: "r1",
        session_id: "s1",
        position: 0,
        sample_id: a.id,
        status: "rated",
        rating: 5,
        familiar: false,
        received_at: timestamp,
      },
      {
        id: "r2",
        session_id: "s2",
        position: 0,
        sample_id: a.id,
        status: "rated",
        rating: 1,
        familiar: true,
        received_at: timestamp,
      },
      {
        id: "r3",
        session_id: "s1",
        position: 1,
        sample_id: b.id,
        status: "rated",
        rating: 4,
        familiar: false,
        received_at: timestamp,
      },
      {
        id: "r4",
        session_id: "s2",
        position: 1,
        sample_id: b.id,
        status: "rated",
        rating: 4,
        familiar: false,
        received_at: timestamp,
      },
      {
        id: "r5",
        session_id: "s3",
        position: 1,
        sample_id: b.id,
        status: "rated",
        rating: 4,
        familiar: false,
        received_at: timestamp,
      },
      {
        id: "r6",
        session_id: "s1",
        position: 2,
        sample_id: c.id,
        status: "skipped",
        rating: null,
        familiar: null,
        received_at: timestamp,
      },
    ],
  };
}
