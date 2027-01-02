import { isRecord, parseAssignment, parseContinuation } from "../../evaluation/review/protocol.js";
import type { Submission } from "../../evaluation/review/protocol.js";
import type { ReviewReceipt, ReviewRequest } from "./local.js";

/** The server could not be reached, or refused. Only a retryable failure can pass by itself. */
export class ApiError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

function refusal(status: number, rpc: string): ApiError {
  if (status === 404 && rpc !== "submit_review_response")
    return new ApiError("This study is unavailable or closed to new reviews.", false);
  if (status === 429 || status >= 500)
    return new ApiError("Submissions are temporarily unavailable. Your saved responses will be retried.", true);
  return new ApiError("The study could not accept this request. Your saved responses remain on this device. Please contact the study owner.", false);
}

export class ReviewApi {
  constructor(private readonly url: string, private readonly key: string, private readonly study: string) {}

  private async rpc(name: string, body: unknown, keepalive = false): Promise<unknown> {
    const response = await fetch(`${this.url.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: this.key, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      keepalive,
    }).catch(() => {
      throw new ApiError("The connection was interrupted. Your saved responses are still on this device.", true);
    });
    if (!response.ok) throw refusal(response.status, name);
    return response.json().catch(() => {
      throw new ApiError("The server returned an unreadable acknowledgement. Please retry.", true);
    });
  }

  async request({ kind, id, token }: ReviewRequest): Promise<ReviewReceipt> {
    const payload = await this.rpc(`${kind}_review`, { study_id: this.study, session_id: id, submission_token: token });
    try {
      switch (kind) {
      case "start": return { kind, sessionId: id, assignment: parseAssignment(payload) };
      case "continue": return { kind, sessionId: id, result: parseContinuation(payload) };
      }
    } catch (error) {
      // The server repeats a continuation, so a bad reply can be asked for again. A bad first assignment stays bad.
      throw new ApiError(error instanceof Error ? error.message : String(error), kind === "continue");
    }
  }

  async submit(response: Submission): Promise<void> {
    // Keepalive lets the last answer finish sending when the reviewer closes the page.
    const ack = await this.rpc("submit_review_response", response, true);
    if (!isRecord(ack) || ack.accepted !== true || ack.response_id !== response.response_id)
      throw new ApiError("The response was not acknowledged. Please retry.", true);
  }
}
