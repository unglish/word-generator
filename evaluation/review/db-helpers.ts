import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import type { SessionRow, Snapshot } from "./model.js";
import type { OwnerApi } from "./owner-api.js";

/** Reads the address and keys of the local Supabase stack. */
export function localEnvironment(): { url: string; secret: string; publishable: string } {
  let status: Record<string, string>;
  try {
    status = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  } catch {
    // Status output contains credentials; never include it in an error report.
    throw new Error("Cannot read local Supabase status. Run npx supabase start first.");
  }
  const { API_URL: url } = status;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("Database tests require a local Supabase instance.");
  return { url, secret: status.SECRET_KEY ?? status.SERVICE_ROLE_KEY, publishable: status.PUBLISHABLE_KEY ?? status.ANON_KEY };
}

export interface Credentials { study_id: string; session_id: string; submission_token: string }
export const credentials = (study: Snapshot): Credentials => ({
  study_id: study.manifest.study_id, session_id: randomUUID(), submission_token: randomBytes(32).toString("hex"),
});

/** Calls the test database as an anonymous reviewer. */
export const request = (resource: string, method = "GET", body?: unknown, headers = {}) => fetch(`${process.env.REVIEW_TEST_URL}/rest/v1/${resource}`, {
  method, headers: { apikey: process.env.REVIEW_TEST_KEY ?? "", "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
});
export const rpc = (name: string, body: unknown) => request(`rpc/${name}`, "POST", body);

export async function removeStudy(owner: OwnerApi, id: string): Promise<void> {
  const sessions = await owner.rows<SessionRow>("review_sessions", { study_id: `eq.${id}` });
  for (const session of sessions) await owner.request(`review_responses?session_id=eq.${session.id}`, "DELETE");
  await owner.request(`review_studies?id=eq.${id}`, "DELETE");
}
