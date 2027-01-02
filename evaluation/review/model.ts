import type { Word } from "../../src/types.js";
import type { Answer, Rubric } from "./protocol.js";

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export interface Manifest {
  schema_version: 1;
  study_id: string;
  rubric: Rubric;
  session_length: number;
  sample_count: number;
  options: { seed: number; morphology: true; trace: true; mode?: "lexicon" };
  effective_config: Json;
  generator: {
    package_version: string;
    commit: string;
    dirty: boolean;
    source_digest: string;
    source_files: { path: string; content: string }[];
    patch: string;
  };
}
export interface Sample { id: string; study_id: string; draw_index: number; spelling: string; word: Word }
export interface Snapshot { manifest: Manifest; digest: string; samples: Sample[] }
export interface StudyRow {
  id: string;
  manifest: Manifest;
  digest: string;
  session_length: number;
  enrollment_open: boolean;
  created_at?: string;
}
export interface SessionRow {
  id: string;
  study_id: string;
  assignments: string[];
  created_at: string;
  completed_at: string | null;
  // Absent in exports created before review chains were introduced.
  chain_id?: string;
  previous_session_id?: string | null;
}
export type ResponseRow = Answer & { id: string; session_id: string; position: number; sample_id: string; received_at: string };
export interface ReviewExport {
  schema_version: 1;
  exported_at: string;
  study: StudyRow;
  samples: Sample[];
  sessions: SessionRow[];
  responses: ResponseRow[];
}
