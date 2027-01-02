import type { Manifest, RunEnvironment } from "./model.js";
import { digest } from "./serialization.js";

export type ReferenceRole = "baseline" | "previous";

export interface EnvironmentDifference {
  role: ReferenceRole;
  runId: string;
  generation: { reference: RunEnvironment; candidate: RunEnvironment };
  evaluation: { reference: RunEnvironment; candidate: RunEnvironment };
  /** The run from the candidate's environment that generated the reference's review draws again. */
  fidelityProbeRunId: string;
}

const evaluationOf = (manifest: Manifest): RunEnvironment => manifest.evaluationEnvironment ?? manifest.environment;
const sameRuntime = (a: RunEnvironment, b: RunEnvironment): boolean =>
  a.node === b.node && a.packageLockDigest === b.packageLockDigest;
const sameEnvironment = (a: Manifest, b: Manifest): boolean =>
  sameRuntime(a.environment, b.environment) && sameRuntime(evaluationOf(a), evaluationOf(b));

/**
 * How a reference's environment differs from the candidate's, or undefined when it does not.
 * A difference is accepted only when some `evidence` from the candidate's environment passed
 * the fidelity probe against that exact reference, and never when `strict` is set.
 */
export function environmentDifference(
  role: ReferenceRole, reference: Manifest, candidate: Manifest, evidence: readonly Manifest[], strict: boolean,
): EnvironmentDifference | undefined {
  if (sameEnvironment(reference, candidate)) return undefined;
  if (strict) {
    throw new Error(sameRuntime(reference.environment, candidate.environment)
      ? "Evaluation runtime or dependency lock differs. Rescore both archives under the same environment before comparing."
      : "Runtime or dependency lock differs. Reproduce under the same environment before comparing.");
  }
  const target = digest(reference);
  const probe = evidence.find(run =>
    sameEnvironment(run, candidate) && run.fidelityProbes?.some(item => item.manifestDigest === target));
  if (!probe) {
    throw new Error(`The ${role} run ${reference.id} comes from a different runtime or dependency lock, and no run captured in the candidate's environment passed a fidelity probe against it. Regenerate that revision with --generator-root, pass such a run with --probe, or compare runs captured together.`);
  }
  return {
    role, runId: reference.id, fidelityProbeRunId: probe.id,
    generation: { reference: reference.environment, candidate: candidate.environment },
    evaluation: { reference: evaluationOf(reference), candidate: evaluationOf(candidate) },
  };
}
