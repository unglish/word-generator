import { createHash, randomBytes } from "node:crypto";
import { isRecord, validAnswer } from "../../protocol.js";
import type { Answer } from "../../protocol.js";
import { digest } from "../../snapshot-data.js";
import { packetFor, validatePlan } from "../comparison-allocation.js";
import { validateEnrollment } from "../comparison-freeze.js";
import type {
  ComparisonExport, ComparisonPlan, ComparisonResponse, EnrollmentRoster, WrittenComparison,
} from "../comparison-model.js";

/** Everything fixed before the first answer. Holds only hashes of the access tokens. */
export interface CollectorManifest {
  version: "written-collector-v1";
  comparison: WrittenComparison;
  plan: ComparisonPlan;
  roster: EnrollmentRoster | null;
  created_at: string;
  owner_token_sha256: string;
  participant_credentials: { participant_slot: string; token_sha256: string }[];
  digest: string;
}
export interface CollectorCredentials {
  version: "written-collector-credentials-v1";
  manifest_digest: string;
  owner_token: string;
  participants: { participant_slot: string; token: string }[];
}
export interface CollectorSubmission { session_id: string; position: number; answer: Answer }
/** A saved answer. Each one holds the hash of the one before it, so a lost or changed line shows. */
export interface CollectorEvent {
  version: "written-response-event-v1";
  sequence: number;
  previous_sha256: string;
  participant_slot: string;
  received_at: string;
  response: ComparisonResponse;
  sha256: string;
}
export interface CollectorState { manifest: CollectorManifest; events: CollectorEvent[] }

/** A refusal that the reviewer's page can show, with its HTTP status. */
export class CollectorError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function createCollector(
  comparison: WrittenComparison, plan: ComparisonPlan, roster: EnrollmentRoster | null, created_at = new Date().toISOString(),
): { manifest: CollectorManifest; credentials: CollectorCredentials } {
  const owner_token = randomBytes(32).toString("hex");
  const participants = comparison.registration.participant_slots.map(participant_slot =>
    ({ participant_slot, token: randomBytes(32).toString("hex") }));
  const content = {
    version: "written-collector-v1" as const,
    comparison,
    plan,
    roster,
    created_at,
    owner_token_sha256: hashToken(owner_token),
    participant_credentials: participants.map(({ participant_slot, token }) => ({ participant_slot, token_sha256: hashToken(token) })),
  };
  const manifest = { ...content, digest: digest(content) };
  validateCollector(manifest);
  return { manifest, credentials: { version: "written-collector-credentials-v1", manifest_digest: manifest.digest, owner_token, participants } };
}

export function validateCollector({ digest: hash, ...content }: CollectorManifest): void {
  if (content.version !== "written-collector-v1" || digest(content) !== hash) throw new Error("Collector manifest changed.");
  validatePlan(content.comparison, content.plan);
  validateEnrollment(content.comparison, content.roster);
}

export function authorizeParticipant(manifest: CollectorManifest, token: string): string {
  const match = manifest.participant_credentials.find(entry => entry.token_sha256 === hashToken(token));
  if (!match) throw new CollectorError("A valid participant link is required.", 401);
  return match.participant_slot;
}
export function authorizeOwner(manifest: CollectorManifest, token: string): void {
  if (hashToken(token) !== manifest.owner_token_sha256) throw new CollectorError("Owner authentication required.", 401);
}

/** The collected answers in the form that `review:compare` reads. */
export const collectedExport = ({ manifest, events }: CollectorState): ComparisonExport => ({
  version: "written-comparison-export-v1", comparison: manifest.comparison, plan: manifest.plan,
  responses: events.map(event => event.response),
});

const isAt = (session_id: string, position: number) => ({ response }: CollectorEvent) =>
  response.session_id === session_id && response.position === position;

/** The participant's first planned word without an answer. Trusts the plan, which was checked when the collection was opened. */
export function nextAssignment({ manifest, events }: CollectorState, participant: string) {
  for (const session of manifest.plan.sessions.filter(session => session.participant_slot === participant)) {
    const position = session.item_ids.findIndex((_, index) => !events.some(isAt(session.id, index)));
    if (position >= 0)
      return { exhausted: false as const, packet: packetFor(manifest.comparison, manifest.plan, session.id), position };
  }
  return { exhausted: true as const };
}

export function parseSubmission(value: unknown): CollectorSubmission {
  if (isRecord(value)) {
    const { session_id, position, answer, ...others } = value;
    if (typeof session_id === "string" && typeof position === "number" && position >= 0 && validAnswer(answer)
      && !Object.keys(others).length) return { session_id, position, answer };
  }
  throw new CollectorError("Invalid answer submission.", 400);
}

/** The record to save for an answer, or null if exactly this answer is already saved. */
export function eventForSubmission(
  state: CollectorState, participant: string, { session_id, position, answer }: CollectorSubmission, received_at: string,
): CollectorEvent | null {
  const { manifest, events } = state;
  const session = manifest.plan.sessions.find(({ id, participant_slot }) => id === session_id && participant_slot === participant);
  const item_id = session?.item_ids[position];
  if (!item_id) throw new CollectorError("This answer does not belong to your assignment.", 403);
  const existing = events.find(isAt(session_id, position));
  if (existing) {
    if (digest(existing.response.answer) === digest(answer)) return null;
    throw new CollectorError("An answer was already saved for this position.", 409);
  }
  const next = nextAssignment(state, participant);
  if (next.exhausted || next.packet.session_id !== session_id || next.position !== position)
    throw new CollectorError("Please answer the current word before continuing.", 409);
  const content = {
    version: "written-response-event-v1" as const,
    sequence: events.length,
    previous_sha256: events.at(-1)?.sha256 ?? manifest.digest,
    participant_slot: participant,
    received_at,
    response: { id: digest([manifest.plan.digest, session_id, position]), session_id, position, item_id, answer },
  };
  return { ...content, sha256: digest(content) };
}

/** Saves every record again in memory. A record that does not come out the same was changed, repeated or moved. */
export function restoreCollector(manifest: CollectorManifest, events: CollectorEvent[]): CollectorState {
  validateCollector(manifest);
  const state: CollectorState = { manifest, events: [] };
  for (const event of events) {
    const { response, participant_slot, received_at } = event;
    const { session_id, position, answer } = response;
    const expected = eventForSubmission(state, participant_slot, parseSubmission({ session_id, position, answer }), received_at);
    if (digest(expected) !== digest(event)) throw new Error("Collector journal changed, duplicated, or reordered.");
    state.events.push(event);
  }
  return state;
}
