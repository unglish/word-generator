import assert from "node:assert/strict";
import { RejectionTraceCollector } from "../../../src/core/rejection-trace.js";
import { chooseRootAttempt } from "../../../src/core/root-attempt-search.js";
import { TraceCollector } from "../../../src/core/trace.js";

const distances = [0, 1, 2];
const criteria = { maxAttempts: 4 };
const target = 5;

function check(sequence: readonly number[]): void {
  const observer = new RejectionTraceCollector(criteria);
  let generated = 0;
  const result = chooseRootAttempt(
    criteria,
    target,
    (index) => {
      assert.equal(index, generated++);
      const phonemeDistance = sequence[index];
      return { phonemeDistance, lengths: { syllables: 1, phonemes: target + phonemeDistance } };
    },
    ({ phonemeDistance, lengths }, index) => ({
      lengths: { ...lengths, letters: 5 },
      value: index,
      score: { phonemeDistance, total: phonemeDistance * 2 },
    }),
    observer,
  );

  const accepted = sequence.findIndex((d) => d === 0);
  const consumed = accepted === -1 ? sequence : sequence.slice(0, accepted + 1);
  const best = accepted === -1
    ? consumed.findIndex((d) => d === Math.min(...consumed))
    : accepted;
  const outcome = accepted === -1 ? null : "exact";
  const pruned = consumed.map((d, index) => d > 0 && consumed.slice(0, index).some((prev) => prev <= d));
  const expectedPruned = pruned.filter(Boolean).length;
  const rejected = accepted === -1 ? consumed : consumed.slice(0, -1);

  const traceCollector = new TraceCollector();
  const selection = observer.finish(result);
  traceCollector.selection = selection;
  const trace = traceCollector.toTrace(false);
  assert.equal(generated, consumed.length);
  assert.equal(trace.attempts, consumed.length - 1, "Trace retries count executed attempts, even when an earlier fallback wins");
  assert.equal(selection.attemptsExecuted, consumed.length);
  assert.equal(selection.selectedAttempt, best);
  assert.equal(selection.acceptedBy, outcome);
  assert.equal(selection.rejectedAttempts, consumed.length - Number(accepted !== -1));
  assert.equal(result.selected.value, best);
  assert.equal(selection.selected.score.total, sequence[best] * 2);
  assert.deepEqual(selection.criteria, criteria);
  assert.deepEqual(selection.rejectionReasons, { phonemeTarget: rejected.filter((d) => d > 0).length });
  assert.equal(selection.prunedLengths.reduce((count, p) => count + p.count, 0), expectedPruned);
  assert.equal(selection.proposedLengths.reduce((count, p) => count + p.count, 0), consumed.length - expectedPruned);
}

let checked = 0;
function visit(sequence: readonly number[]): void {
  if (sequence.length < criteria.maxAttempts) {
    for (const d of distances) visit([...sequence, d]);
    return;
  }
  try {
    check(sequence);
  } catch (error) {
    throw new Error(`Root attempt counterexample with distances ${JSON.stringify(sequence)}`, { cause: error });
  }
  checked++;
}

visit([]);
console.log(`Root attempt search verified across ${checked} proposal sequences.`);
