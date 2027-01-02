import type { Snapshot } from "../model.js";
import { digest, validateSnapshot } from "../snapshot-data.js";
import { SCORING_VERSION, type ReferenceModel } from "./model.js";
import { scoreWord } from "./score.js";

/** Scores every word of the frozen studies, and records which code and model scored them. */
export function scoreSnapshots(snapshots: Snapshot[], model: ReferenceModel, implementation_digest: string, comparator_digest: string) {
  const studies = snapshots.map(snapshot => {
    validateSnapshot(snapshot);
    const { manifest, digest: snapshot_digest, samples } = snapshot;
    return {
      study_id: manifest.study_id,
      snapshot_digest,
      source_digest: manifest.generator.source_digest,
      rows: samples.map(({ id, draw_index, spelling, word }) =>
        ({ sample_id: id, draw_index, spelling, word_digest: digest(word), scores: scoreWord(word, spelling, model) })),
    };
  });
  const artifact = { version: SCORING_VERSION, model_digest: digest(model), implementation_digest, comparator_digest, studies };
  return { ...artifact, digest: digest(artifact) };
}
export type MachineArtifact = ReturnType<typeof scoreSnapshots>;
export type MachineRow = MachineArtifact["studies"][number]["rows"][number];

export function validateMachineArtifact({ digest: hash, ...artifact }: MachineArtifact): void {
  if (artifact.version !== SCORING_VERSION || digest(artifact) !== hash) throw new Error("Invalid machine-score artifact or version.");
}
