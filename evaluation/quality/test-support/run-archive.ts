import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Draw, Manifest, Protocol } from "../model.js";
import { digest } from "../serialization.js";

/** Two short streams per cohort, enough to capture, rescore and compare a run. */
export const shortProtocol = (id: string): Protocol => ({
  schemaVersion: 1, id, wordsPerReplicate: 8, reviewDrawsPerReplicate: 2,
  profiles: [{ id: "lexicon", options: { morphology: true }, seeds: { development: [42, 123], validation: [456, 789] } }],
});

async function text(directory: string, file: string): Promise<string> {
  const bytes = await readFile(join(directory, file));
  return (file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString();
}

export async function readJson<T>(directory: string, file: string): Promise<T> {
  return JSON.parse(await text(directory, file)) as T;
}

export async function readShard(directory: string, file: string): Promise<Draw[]> {
  return (await text(directory, file)).trim().split("\n").map(line => JSON.parse(line) as Draw);
}

/** Write new bytes and pin them in `manifest`; `saveManifest` stores the change. */
export async function replaceArtifact(directory: string, manifest: Manifest, file: string, bytes: Buffer): Promise<void> {
  await writeFile(join(directory, file), bytes);
  const artifact = manifest.artifacts.find(item => item.file === file);
  if (!artifact) throw new Error(`The manifest does not list ${file}.`);
  Object.assign(artifact, {
    sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length,
  });
}

export async function saveManifest(directory: string, manifest: Manifest): Promise<void> {
  await writeFile(join(directory, "manifest.json"), JSON.stringify({ manifest, digest: digest(manifest) }));
}
