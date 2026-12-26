import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { credentials, removeStudy, rpc } from "./db-helpers.js";
import { fixtureSnapshot } from "./fixtures.js";
import type { ResponseRow, SessionRow, Snapshot } from "./model.js";
import { OwnerApi } from "./owner-api.js";
import { parseAssignment } from "./protocol.js";

const owner = new OwnerApi(process.env.REVIEW_TEST_URL!, process.env.REVIEW_TEST_SECRET!);
const studies: Snapshot[] = [];

async function start(study: Snapshot): Promise<string[]> {
  const response = await rpc("start_review", credentials(study));
  expect(response.status, await response.clone().text()).toBe(200);
  return parseAssignment(await response.json()).items.map(item => item.sample_id);
}

/** Stores batches of the same words directly, as if reviewers had opened them at that time. */
async function insertBatches(study: Snapshot, ids: string[], count: number, rated: boolean, at: Date) {
  const time = at.toISOString();
  const sessions = Array.from({ length: count }, () => ({
    id: randomUUID(), study_id: study.manifest.study_id, token_hash: "\\x00", assignments: ids, created_at: time,
  }));
  await owner.request("review_sessions", "POST", sessions);
  if (!rated) return;
  await owner.request("review_responses", "POST", sessions.flatMap(session => ids.map((sample_id, position) => ({
    id: randomUUID(), session_id: session.id, position, sample_id, status: "rated", rating: 3, familiar: false, received_at: time,
  }))));
}

/** Recounts the stored rows, then checks that a new batch receives the words that the rule puts first. */
async function expectRule(study: Snapshot) {
  const sessions = await owner.rows<SessionRow>("review_sessions", { study_id: `eq.${study.manifest.study_id}` });
  const responses = await owner.rows<ResponseRow>("review_responses", { sample_id: `in.(${study.samples.map(sample => sample.id).join(",")})` });
  const priority = (id: string) => [
    responses.filter(response => response.sample_id === id).length,
    sessions.flatMap(session => session.assignments).filter(assigned => assigned === id).length,
  ];
  const sorted = (ids: string[]) => ids.map(priority).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const ids = await start(study);
  expect(sorted(ids)).toEqual(sorted(study.samples.map(sample => sample.id)).slice(0, study.manifest.session_length));
}

afterAll(async () => {
  for (const study of studies) await removeStudy(owner, study.manifest.study_id);
});

describe("coverage counts", () => {
  // The first batch saves a count of the old rows. The numbers are chosen so that counting
  // old rows twice, or leaving out old or new rows, puts other words first.
  it.each([["ratings", true], ["assignments", false]])("add %s from before and after the saved count once each", async (_name, rated) => {
    const study = fixtureSnapshot(`test-coverage-${randomUUID()}`, ["blim", "sproke", "thindle", "glave", "prane", "strem"], 2);
    studies.push(study);
    await owner.importStudy(study);
    const ids = study.samples.map(sample => sample.id);
    const earlier = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await insertBatches(study, ids.slice(0, 2), 4, rated, earlier);
    await insertBatches(study, ids.slice(4, 6), 9, rated, earlier);
    expect((await start(study)).sort()).toEqual(ids.slice(2, 4).sort());
    await insertBatches(study, ids.slice(2, 4), 5, rated, new Date());
    for (let i = 0; i < 4; i++) await expectRule(study);
  });

  it("start again when a study is deleted and imported again", async () => {
    const study = fixtureSnapshot(`test-coverage-${randomUUID()}`, ["blim", "sproke", "thindle", "glave"], 2);
    studies.push(study);
    await owner.importStudy(study);
    const ids = study.samples.map(sample => sample.id);
    await insertBatches(study, ids.slice(0, 2), 3, true, new Date(Date.now() - 2 * 60 * 60 * 1000));
    await start(study);
    await removeStudy(owner, study.manifest.study_id);
    await owner.importStudy(study);
    await insertBatches(study, ids.slice(2, 4), 1, true, new Date());
    await expectRule(study);
  });
});
