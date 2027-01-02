import { validateSnapshot } from "./snapshot-data.js";
import type { ResponseRow, ReviewExport, Sample, SessionRow, Snapshot, StudyRow } from "./model.js";

/** The owner's access to the review database. */
export class OwnerApi {
  constructor(private readonly url: string, private readonly key: string, private readonly transport: typeof fetch = fetch) {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:" && !["localhost", "127.0.0.1"].includes(hostname))
      throw new Error("Use HTTPS for a hosted database.");
    if (!key) throw new Error("SUPABASE_SECRET_KEY is required for owner commands.");
  }

  async request(resource: string, method = "GET", body?: unknown): Promise<string> {
    const response = await this.transport(`${this.url.replace(/\/$/, "")}/rest/v1/${resource}`, {
      method,
      headers: { apikey: this.key, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok)
      throw new Error(`Database ${method} failed (${response.status}). Check credentials, migrations, and study content.`);
    return response.text();
  }

  /** Reads every matching row. Paging by ID stays stable when other sessions insert rows during an export. */
  async rows<T>(table: string, filters: Record<string, string> = {}, select = "*"): Promise<T[]> {
    const rows: (T & { id: string })[] = [];
    for (;;) {
      const params = new URLSearchParams({ ...filters, select, order: "id.asc", limit: "500" });
      const last = rows.at(-1);
      if (last) params.append("id", `gt.${last.id}`);
      const page: (T & { id: string })[] = JSON.parse(await this.request(`${table}?${params}`));
      if (!page.length) return rows;
      rows.push(...page);
    }
  }

  private async samples(studyId: string): Promise<Sample[]> {
    const samples = await this.rows<Sample>("review_samples", { study_id: `eq.${studyId}` });
    return samples.sort((a, b) => a.draw_index - b.draw_index);
  }

  /** Uploads what is missing, and opens the study only after the database holds exactly the frozen words. */
  async importStudy(snapshot: Snapshot): Promise<void> {
    validateSnapshot(snapshot);
    const { manifest, digest } = snapshot;
    const id = manifest.study_id;
    const [existing] = await this.rows<StudyRow>("review_studies", { id: `eq.${id}` });
    if (!existing)
      await this.request("review_studies", "POST", { id, manifest, digest, session_length: manifest.session_length, enrollment_open: false });
    else if (existing.digest !== digest)
      throw new Error("This study ID already contains different frozen content. Create a new study ID.");
    const uploaded = new Set((await this.samples(id)).map(sample => sample.id));
    const missing = snapshot.samples.filter(sample => !uploaded.has(sample.id));
    for (let i = 0; i < missing.length; i += 20) await this.request("review_samples", "POST", missing.slice(i, i + 20));
    validateSnapshot({ ...snapshot, samples: await this.samples(id) });
    await this.request(`review_studies?id=eq.${id}`, "PATCH", { enrollment_open: true });
  }

  async exportStudy(id: string): Promise<ReviewExport> {
    const [study] = await this.rows<StudyRow>("review_studies", { id: `eq.${id}` });
    if (!study) throw new Error("Study not found.");
    const exported_at = new Date().toISOString();
    const samples = await this.samples(id);
    validateSnapshot({ manifest: study.manifest, digest: study.digest, samples });
    const sessions = await this.rows<SessionRow>("review_sessions", { study_id: `eq.${id}`, created_at: `lte.${exported_at}` },
      "id,study_id,assignments,created_at,completed_at,chain_id,previous_session_id");
    const responses: ResponseRow[] = [];
    // Select by session in bounded groups, so unrelated studies never enter an export.
    for (let i = 0; i < sessions.length; i += 50) {
      const ids = sessions.slice(i, i + 50).map(session => session.id);
      responses.push(...await this.rows<ResponseRow>("review_responses", { session_id: `in.(${ids.join(",")})`, received_at: `lte.${exported_at}` }));
    }
    return { schema_version: 1, exported_at, study, samples, sessions, responses };
  }
}
