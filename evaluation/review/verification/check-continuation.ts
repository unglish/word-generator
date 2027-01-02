import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { latestSession, pendingReviewRequest, phaseOf, ReviewStore, StalePositionError } from "../../../demo/review/local.js";
import type { LocalSession, Phase } from "../../../demo/review/local.js";
import { RUBRIC } from "../protocol.js";
import type { Answer, Assignment, Continuation, Submission } from "../protocol.js";

/** Two one-word batches, from the first request to the end of the study. A review only ever moves one stage on. */
const STAGES: readonly { batch: 0 | 1; phase: Phase["kind"] }[] = [
  { batch: 0, phase: "starting" },
  { batch: 0, phase: "reviewing" },
  { batch: 0, phase: "sending" },
  { batch: 0, phase: "finished" },
  { batch: 0, phase: "continuing" },
  { batch: 1, phase: "reviewing" },
  { batch: 1, phase: "sending" },
  { batch: 1, phase: "finished" },
  { batch: 1, phase: "continuing" },
  { batch: 1, phase: "exhausted" },
];

const REQUESTS: Partial<Record<Phase["kind"], "start" | "continue">> = { starting: "start", continuing: "continue" };

interface State {
  stage: number;
  /** How many answers the server has stored. Its reply may arrive at any time from then on, and more than once. */
  stored: number;
}
type Action = "reload" | "assignment reply" | "answer" | "server stores answer" | "answer reply" | "request next batch" | "continuation reply";
interface Step { action: Action; batch: 0 | 1; after: State; rejected: boolean }

/** Everything that can happen next. An action moves the review on only from its own stage, and is otherwise harmless. */
function stepsFrom(state: State): Step[] {
  const { stage, stored } = state;
  const step = (action: Action, batch: 0 | 1, from?: number, rejected = false): Step =>
    ({ action, batch, rejected, after: stage === from ? { stage: stage + 1, stored } : state });
  const steps = [step("reload", 0), step("assignment reply", 0, 0)];
  for (const batch of [0, 1] as const) {
    const reviewing = batch === 0 ? 1 : 5;
    const [sending, finished, continuing] = [reviewing + 1, reviewing + 2, reviewing + 3];
    if (stage >= reviewing) steps.push(step("answer", batch, reviewing, stage > reviewing));
    if (stage >= reviewing || batch === 0) steps.push(step("request next batch", batch, finished, stage < finished));
    if (stage === sending) steps.push({ ...step("server stores answer", batch), after: { stage, stored: batch + 1 } });
    if (stored > batch) steps.push(step("answer reply", batch, sending));
    if (stage >= continuing) steps.push(step("continuation reply", batch, continuing));
  }
  return steps;
}

const assignment = (spelling: string): Assignment =>
  ({ rubric: RUBRIC, items: [{ position: 0, sample_id: `sample-${spelling}`, spelling }] });
const SECOND = { session_id: "00000000-0000-4000-8000-000000000002", submission_token: "b".repeat(64), assignment: assignment("sproke") };
const CONTINUATIONS: Continuation[] = [{ exhausted: false, ...SECOND }, { exhausted: true }];
const ANSWER: Answer = { status: "rated", rating: 4, familiar: false, comment: "Saved before advancing" };

/** Takes the steps against the real store in two tabs, and compares what it saved with the model after each one. */
async function replay(path: readonly Step[]): Promise<void> {
  const key = crypto.randomUUID();
  let firstTab = await ReviewStore.open();
  const secondTab = await ReviewStore.open();
  let previous = await firstTab.ensure(key);
  const batches = [
    { id: previous.id, token: previous.token, assignment: assignment("blim") },
    { id: SECOND.session_id, token: SECOND.submission_token, assignment: SECOND.assignment },
  ];
  const answers: Submission[] = [];

  function compare(saved: LocalSession, { stage }: State): void {
    const { batch, phase } = STAGES[stage];
    const { id, token } = batches[batch];
    assert.equal(saved.id, id, "Continuing must retain the completed batch identity until its reply arrives");
    assert.equal(saved.token, token);
    assert.equal(phaseOf(saved).kind, phase);
    assert.deepEqual(saved.assignment, phase === "starting" ? null : batches[batch].assignment);
    assert.equal(saved.next, phase === "starting" || phase === "reviewing" ? 0 : 1);
    assert.deepEqual(saved.outbox, phase === "sending" ? [answers[batch]] : []);
    const kind = REQUESTS[phase];
    assert.deepEqual(pendingReviewRequest(saved), kind && { kind, id, token });
  }

  async function take({ action, batch, rejected }: Step): Promise<void> {
    const { id: sessionId, token } = batches[batch];
    switch (action) {
    case "reload":
      firstTab.close();
      firstTab = await ReviewStore.open();
      return;
    case "assignment reply":
      await secondTab.receive(key, { kind: "start", sessionId, assignment: batches[0].assignment });
      return;
    case "answer": {
      const attempt = firstTab.enqueue(key, { sessionId, position: 0 }, ANSWER);
      if (rejected) return assert.rejects(attempt, StalePositionError);
      const [answer] = (await attempt).outbox;
      const { response_id } = answer;
      assert.match(response_id, /^[0-9a-f-]{36}$/);
      assert.notEqual(response_id, answers[0]?.response_id);
      assert.deepEqual(answer, { session_id: sessionId, submission_token: token, response_id, position: 0, ...ANSWER });
      answers[batch] = answer;
      return;
    }
    case "server stores answer":
      return;
    case "answer reply":
      await secondTab.acknowledge(key, answers[batch].response_id);
      return;
    case "request next batch": {
      const attempt = firstTab.nextBatch(key, sessionId);
      if (rejected) return assert.rejects(attempt, /Wait until all responses are received/);
      await attempt;
      return;
    }
    case "continuation reply":
      await secondTab.receive(key, { kind: "continue", sessionId, result: CONTINUATIONS[batch] });
    }
  }

  for (const [index, step] of path.entries()) {
    try {
      await take(step);
      const saved = await firstTab.get(key);
      assert(saved);
      compare(saved, step.after);
      assert.deepEqual(latestSession(saved, previous), saved, "An earlier snapshot must not rewind the rendered session");
      previous = saved;
    } catch (cause) {
      const history = path.slice(0, index + 1).map(({ action, batch }) => `${action} [batch ${batch + 1}]`).join(" → ");
      throw new Error(`Review continuation counterexample: ${history}`, { cause });
    }
  }
  firstTab.close();
  secondTab.close();
}

const initial: State = { stage: 0, stored: 0 };
const queue: { state: State; path: Step[] }[] = [{ state: initial, path: [] }];
const reached = new Set([JSON.stringify(initial)]);
let transitions = 0;
for (const { state, path } of queue) {
  for (const step of stepsFrom(state)) {
    await replay([...path, step]);
    transitions++;
    const key = JSON.stringify(step.after);
    if (!reached.has(key)) queue.push({ state: step.after, path: [...path, step] });
    reached.add(key);
  }
}
console.log(`Review continuation verified: ${reached.size} states, ${transitions} transitions.`);
