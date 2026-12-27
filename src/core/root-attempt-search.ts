import { isDecidedRejection } from "./length-semantics.js";
import type { AttemptScore } from "./length-semantics.js";
import type { AttemptLengths, PrunedAttemptLengths, SelectionTrace } from "./trace.js";

export interface AttemptCriteria {
  maxAttempts: number;
}

interface RootProposal {
  lengths: PrunedAttemptLengths;
}

interface ScoredAttempt<T> {
  lengths: AttemptLengths;
  score: AttemptScore;
  value: T;
}

export interface RootSelection<T> extends Pick<SelectionTrace, "acceptedBy"> {
  selected: ScoredAttempt<T>;
  selectedAttempt: number;
  attemptsExecuted: number;
}

interface AttemptObserver {
  recordRejected(lengths: AttemptLengths): void;
  recordPruned(lengths: PrunedAttemptLengths): void;
}

export function chooseRootAttempt<P extends RootProposal, T>(
  criteria: AttemptCriteria,
  targetPhonemes: number,
  propose: (attempt: number) => P,
  score: (proposal: P, attempt: number) => ScoredAttempt<T>,
  observer?: AttemptObserver,
): RootSelection<T> {
  let best: { selected: ScoredAttempt<T>; selectedAttempt: number } | undefined;
  for (let attempt = 0; attempt < criteria.maxAttempts; attempt++) {
    const proposal = propose(attempt);
    const bestScore = best?.selected.score.total ?? Infinity;
    if (isDecidedRejection(Math.abs(proposal.lengths.phonemes - targetPhonemes), bestScore)) {
      observer?.recordPruned(proposal.lengths);
      continue;
    }
    const candidate = score(proposal, attempt);
    if (candidate.score.phonemeDistance === 0) {
      return {
        selected: candidate,
        selectedAttempt: attempt,
        attemptsExecuted: attempt + 1,
        acceptedBy: "exact",
      };
    }
    observer?.recordRejected(candidate.lengths);
    if (candidate.score.total < bestScore) {
      best = { selected: candidate, selectedAttempt: attempt };
    }
  }
  if (!best) throw new Error("Failed to generate word");
  return { ...best, attemptsExecuted: criteria.maxAttempts, acceptedBy: null };
}
