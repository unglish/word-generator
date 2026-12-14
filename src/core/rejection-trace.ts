import type { AttemptAssessment } from "./length-semantics.js";
import type { AttemptCriteria, RootSelection } from "./root-attempt-search.js";
import type { AttemptLengths, PrunedAttemptLengths, SelectionTrace } from "./trace.js";

export class RejectionTraceCollector {
  private readonly proposals = new Map<string, AttemptLengths & { count: number }>();
  private readonly pruned = new Map<string, PrunedAttemptLengths & { count: number }>();
  private readonly reasons: SelectionTrace["rejectionReasons"] = {
    phonemeTarget: 0, letterLength: 0, warmup: 0,
  };

  constructor(private readonly criteria: AttemptCriteria) {}

  record(lengths: AttemptLengths, assessment: AttemptAssessment): void {
    // Acceptance ends the search. Include the final version of that proposal in finish().
    if (assessment.acceptedBy) return;
    const key = `${lengths.syllables}/${lengths.phonemes}/${lengths.letters}`;
    const bin = this.proposals.get(key) ?? { ...lengths, count: 0 };
    bin.count++;
    this.proposals.set(key, bin);

    if (assessment.failed.phonemeTarget) this.reasons.phonemeTarget++;
    if (assessment.failed.letterLength) this.reasons.letterLength++;
    if (assessment.failed.warmup) this.reasons.warmup++;
  }

  recordPruned(lengths: PrunedAttemptLengths): void {
    const key = `${lengths.syllables}/${lengths.phonemes}`;
    const bin = this.pruned.get(key) ?? { ...lengths, count: 0 };
    bin.count++;
    this.pruned.set(key, bin);
    this.reasons.phonemeTarget++;
  }

  finish({ selected, selectedAttempt, attemptsExecuted, acceptedBy, scheduledRelaxedAfter }: RootSelection<unknown>): SelectionTrace {
    const proposedLengths = [...this.proposals.values()];
    if (acceptedBy) {
      const { syllables, phonemes, letters } = selected.lengths;
      const i = proposedLengths.findIndex(b => b.syllables === syllables && b.phonemes === phonemes && b.letters === letters);
      if (i < 0) proposedLengths.push({ ...selected.lengths, count: 1 });
      else proposedLengths[i] = { ...proposedLengths[i], count: proposedLengths[i].count + 1 };
    }
    return {
      status: acceptedBy === null ? "fallback" : "accepted",
      acceptedBy,
      attemptsExecuted,
      selectedAttempt,
      rejectedAttempts: attemptsExecuted - Number(acceptedBy !== null),
      rejectionReasons: { ...this.reasons },
      criteria: { ...this.criteria },
      ...(scheduledRelaxedAfter === undefined ? {} : { scheduledRelaxedAfter }),
      selected: { ...selected.lengths, score: { ...selected.score } },
      proposedLengths,
      prunedLengths: [...this.pruned.values()],
    };
  }
}
