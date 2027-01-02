import type { Answer, Assignment, Continuation, Submission } from "../../evaluation/review/protocol.js";
import { validAnswer } from "../../evaluation/review/protocol.js";

/**
 * One batch of words as IndexedDB holds it. Reviewers' browsers already hold this shape, so never rename
 * or reinterpret a field. Read where the batch stands with `phaseOf`.
 */
export interface LocalSession {
  id: string;
  token: string;
  revision: number;
  assignment: Assignment | null;
  /** The position of the word to answer next. */
  next: number;
  /** Answers that the server has not acknowledged yet. */
  outbox: readonly Submission[];
  continuing?: boolean;
  exhausted?: boolean;
}

export type Phase =
  | { kind: "starting" }
  | { kind: "reviewing" | "sending" | "finished" | "continuing" | "exhausted"; assignment: Assignment };

export function phaseOf({ assignment, next, outbox, continuing, exhausted }: LocalSession): Phase {
  if (!assignment) return { kind: "starting" };
  if (next < assignment.items.length) return { kind: "reviewing", assignment };
  if (outbox.length) return { kind: "sending", assignment };
  if (exhausted) return { kind: "exhausted", assignment };
  return { kind: continuing ? "continuing" : "finished", assignment };
}

export interface ReviewRequest { kind: "start" | "continue"; id: string; token: string }

export type ReviewReceipt = { sessionId: string } & (
  | { kind: "start"; assignment: Assignment }
  | { kind: "continue"; result: Continuation }
);

export interface ReviewPosition { sessionId: string; position: number }

const REQUESTS: Record<Phase["kind"], ReviewRequest["kind"] | undefined> = {
  starting: "start", reviewing: undefined, sending: undefined, finished: undefined, continuing: "continue", exhausted: undefined,
};

/** What the batch has to ask the server for before the reviewer can go on. */
export function pendingReviewRequest(session: LocalSession): ReviewRequest | undefined {
  const kind = REQUESTS[phaseOf(session).kind];
  return kind && { kind, id: session.id, token: session.token };
}

export function latestSession(current: LocalSession, incoming: LocalSession): LocalSession {
  return current.revision > incoming.revision ? current : incoming;
}

export class StalePositionError extends Error {
  constructor(readonly saved: LocalSession) {
    super("This word was already submitted in another tab. Your current position has been restored.");
  }
}

/** A batch that has not been requested, or saved, yet. */
export function newSession(): LocalSession {
  const bytes = [...crypto.getRandomValues(new Uint8Array(32))];
  return {
    id: crypto.randomUUID(),
    token: bytes.map(byte => byte.toString(16).padStart(2, "0")).join(""),
    revision: 0,
    assignment: null,
    next: 0,
    outbox: [],
  };
}

export class ReviewStore {
  private constructor(private readonly database: IDBDatabase) {}

  static open(): Promise<ReviewStore> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("unglish-review-v1", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("sessions");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(new ReviewStore(request.result));
      };
    });
  }

  close(): void {
    this.database.close();
  }

  get(key: string): Promise<LocalSession | undefined> {
    return new Promise((resolve, reject) => {
      const request = this.database.transaction("sessions").objectStore("sessions").get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /** Reads, changes and saves a session in one transaction, so that tabs cannot overwrite each other. */
  private transaction(key: string, change: (saved: LocalSession | undefined) => LocalSession): Promise<LocalSession> {
    return new Promise((resolve, reject) => {
      const tx = this.database.transaction("sessions", "readwrite");
      const request: IDBRequest<LocalSession | undefined> = tx.objectStore("sessions").get(key);
      tx.onabort = () => reject(tx.error ?? new Error("Local storage transaction failed."));
      request.onsuccess = () => {
        const saved = request.result;
        try {
          let session = change(saved);
          if (session !== saved) {
            session = { ...session, revision: session.revision + 1 };
            tx.objectStore("sessions").put(session, key);
          }
          tx.oncomplete = () => resolve(session);
        } catch (error) {
          reject(error);
          tx.abort();
        }
      };
    });
  }

  private update(key: string, change: (saved: LocalSession) => LocalSession): Promise<LocalSession> {
    return this.transaction(key, saved => {
      if (!saved) throw new Error("Local session is missing.");
      return change(saved);
    });
  }

  /** Saves new credentials before anything is requested with them. */
  ensure(key: string): Promise<LocalSession> {
    return this.transaction(key, saved => saved ?? newSession());
  }

  /** Records that the reviewer wants more words. The batch keeps its identity until the server's reply is saved. */
  nextBatch(key: string, completedId: string): Promise<LocalSession> {
    return this.update(key, saved => {
      const { kind } = phaseOf(saved);
      if (saved.id !== completedId || kind === "continuing" || kind === "exhausted") return saved;
      if (kind !== "finished") throw new Error("Wait until all responses are received before continuing.");
      return { ...saved, continuing: true };
    });
  }

  /** Saves a reply. A late reply, or one for an earlier batch, changes nothing. */
  receive(key: string, receipt: ReviewReceipt): Promise<LocalSession> {
    return this.update(key, saved => {
      if (pendingReviewRequest(saved)?.kind !== receipt.kind || saved.id !== receipt.sessionId) return saved;
      if (receipt.kind === "start") return { ...saved, assignment: receipt.assignment };
      const { result } = receipt;
      if (result.exhausted) return { ...saved, continuing: false, exhausted: true };
      const { session_id: id, submission_token: token, assignment } = result;
      return { id, token, revision: saved.revision, assignment, next: 0, outbox: [] };
    });
  }

  async enqueue(key: string, { sessionId, position }: ReviewPosition, answer: Answer): Promise<LocalSession> {
    if (!validAnswer(answer)) throw new Error("Choose a rating or skip this word.");
    return this.transaction(key, saved => {
      if (!saved?.assignment) throw new Error("The assignment is missing.");
      if (saved.id !== sessionId || saved.next !== position) throw new StalePositionError(saved);
      if (phaseOf(saved).kind !== "reviewing") throw new Error("This review is already complete.");
      const response: Submission = {
        session_id: saved.id, submission_token: saved.token, response_id: crypto.randomUUID(), position, ...answer,
      };
      return { ...saved, next: position + 1, outbox: [...saved.outbox, response] };
    });
  }

  acknowledge(key: string, responseId: string): Promise<LocalSession> {
    return this.update(key, saved => {
      const outbox = saved.outbox.filter(response => response.response_id !== responseId);
      return outbox.length === saved.outbox.length ? saved : { ...saved, outbox };
    });
  }
}
