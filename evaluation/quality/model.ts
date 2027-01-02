import type { Word, WordGenerationOptions } from "../../src/types.js";
import type { DistributionScore } from "./distribution.js";
import type { MetricDefinition, MetricId } from "./metrics.js";
import type { Json, SourceFile } from "./serialization.js";

export type Cohort = "development" | "validation";
type ProfileOptions = Required<Pick<WordGenerationOptions, "morphology">> & Pick<WordGenerationOptions, "syllableCount">;
export interface Protocol<Options extends ProfileOptions = ProfileOptions> {
  schemaVersion: 1;
  id: string;
  wordsPerReplicate: number;
  reviewDrawsPerReplicate: number;
  profiles: Array<{ id: string; options: Options; seeds: Record<Cohort, number[]> }>;
}
/** Old manifests, and the protocols that replay them, may record the retired option. */
export type ArchivedProtocol = Protocol<ProfileOptions & { mode?: "lexicon" | "text" }>;
export type Profile = ArchivedProtocol["profiles"][number];

export interface Draw {
  profile: string;
  seed: number;
  drawIndex: number;
  word: Word;
}

export interface MetricCount { hits: number; eligible: number; rate: number | null }
export type MetricCounts = Record<MetricId, MetricCount>;
export interface ReplicateSummary { seed: number; words: number; metrics: MetricCounts }
export interface StratumSummary { id: string; words: number; metrics: MetricCounts }
export interface ProfileSummary {
  id: string;
  words: number;
  uniqueSpellings: number;
  meanLetters: number;
  syllableCounts: Record<string, number>;
  phonemeLengths: Record<string, number>;
  morphologyCounts: Record<string, number>;
  distributions: { phonemes: DistributionScore; trigrams: DistributionScore };
  metrics: MetricCounts;
  replicates: ReplicateSummary[];
  strata: StratumSummary[];
}
/** What makes two runs comparable: the same words to draw, measured by the same code against the same references. */
export interface RunDigests { protocolDigest: string; evaluatorDigest: string; referenceDigest: string }
export interface RunSummary extends RunDigests {
  schemaVersion: 1;
  id: string;
  cohort: Cohort;
  definitions: readonly MetricDefinition[];
  profiles: ProfileSummary[];
}

export interface Artifact { file: string; sha256: string; bytes: number }
export interface RunEnvironment { node: string; platform: string; arch: string; packageLockDigest: string }
export interface FidelityProbe { runId: string; manifestDigest: string; reviewDraws: number }
export interface Manifest extends RunDigests {
  schemaVersion: 1;
  id: string;
  createdAt: string;
  cohort: Cohort;
  protocol: ArchivedProtocol;
  generator: { commit: string; dirty: boolean; sourceDigest: string; effectiveConfig: Json; patch: string };
  /** Where the words were generated. Rescoring keeps it. */
  environment: RunEnvironment;
  /** Where the words were rescored, if they were. */
  evaluationEnvironment?: RunEnvironment;
  rescore?: { parentId: string; parentManifestDigest: string; parentEvaluatorDigest: string };
  /** Committed runs whose review draws this capture generated again, byte for byte. */
  fidelityProbes?: FidelityProbe[];
  artifacts: Artifact[];
}
export interface SourceArchive {
  generator: SourceFile[];
  evaluator: SourceFile[];
  references: SourceFile[];
  packageFiles: SourceFile[];
  /** Rescoring keeps the generator's own dependencies apart from these. */
  evaluatorPackageFiles?: SourceFile[];
}
export interface ArchivedProvenance { manifest: Manifest; digest: string; sources: SourceArchive }
