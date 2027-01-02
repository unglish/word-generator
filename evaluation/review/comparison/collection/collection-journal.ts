import { constants } from "node:fs";
import { mkdir, open, readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { eventForSubmission, parseSubmission, restoreCollector } from "./collection-core.js";
import type { CollectorCredentials, CollectorEvent, CollectorManifest, CollectorState, CollectorSubmission } from "./collection-core.js";

/** Returns only once the text is on the disk. */
async function writeDurably(path: string, text: string, flags: string | number = "wx"): Promise<void> {
  const file = await open(path, flags, 0o600);
  try {
    await file.writeFile(text);
    await file.sync();
  } finally {
    await file.close();
  }
}

export async function initializeCollector(directory: string, manifest: CollectorManifest, credentials: CollectorCredentials): Promise<void> {
  await mkdir(directory, { mode: 0o700 });
  await writeDurably(join(directory, "manifest.json"), `${JSON.stringify(manifest)}\n`);
  await writeDurably(join(directory, "credentials.json"), `${JSON.stringify(credentials)}\n`);
  await writeDurably(join(directory, "responses.jsonl"), "");
  const folder = await open(directory, "r");
  await folder.sync();
  await folder.close();
}

export function parseJournal(text: string): CollectorEvent[] {
  const lines = text.split("\n");
  if (lines.pop() !== "") throw new Error("Interrupted collector journal; preserve it for owner recovery before resuming.");
  return lines.map(line => JSON.parse(line));
}

export async function loadCollection(directory: string): Promise<CollectorState> {
  const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"));
  return restoreCollector(manifest, parseJournal(await readFile(join(directory, "responses.jsonl"), "utf8")));
}

/** The only writer of a collection. Saves one answer at a time. */
export class CollectorJournal {
  private status: "open" | "failed" | "closed" = "open";
  private queue: Promise<unknown> = Promise.resolve();
  private constructor(private readonly directory: string, readonly state: CollectorState) {}

  static async openWriter(directory: string): Promise<CollectorJournal> {
    const lock = join(directory, "writer.lock");
    await writeDurably(lock, `${JSON.stringify({ pid: process.pid, created_at: new Date().toISOString() })}\n`);
    try {
      return new CollectorJournal(directory, await loadCollection(directory));
    } catch (error) {
      await unlink(lock);
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.status === "closed") return;
    this.status = "closed";
    await this.queue;
    await unlink(join(this.directory, "writer.lock"));
  }

  async submit(participant: string, value: unknown): Promise<{ saved: true; duplicate: boolean }> {
    const submission = parseSubmission(value);
    const saving = this.queue.then(() => this.save(participant, submission));
    this.queue = saving.catch(() => undefined);
    return saving;
  }

  private async save(participant: string, submission: CollectorSubmission): Promise<{ saved: true; duplicate: boolean }> {
    if (this.status !== "open") throw new Error("Collector storage is closed or needs owner recovery before more answers can be saved.");
    const event = eventForSubmission(this.state, participant, submission, new Date().toISOString());
    if (!event) return { saved: true, duplicate: true };
    try {
      // Without O_CREAT, so that a journal that disappeared is an error and not a new, empty one.
      await writeDurably(join(this.directory, "responses.jsonl"), `${JSON.stringify(event)}\n`, constants.O_APPEND | constants.O_WRONLY);
    } catch (error) {
      this.status = "failed";
      throw error;
    }
    this.state.events.push(event);
    return { saved: true, duplicate: false };
  }
}
