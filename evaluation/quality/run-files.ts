/** Reads and writes the files of a run. A manifest pins every other file by size and SHA-256. */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip, gunzipSync, gzipSync } from "node:zlib";
import type { Artifact, Draw, Manifest, RunSummary } from "./model.js";
import { digest } from "./serialization.js";

export const streamFile = (profile: string, seed: number): string => `words/${profile}-${seed}.jsonl.gz`;

export async function saveJson(directory: string, file: string, value: unknown): Promise<void> {
  const content = `${JSON.stringify(value)}\n`;
  await writeFile(join(directory, file), file.endsWith(".gz") ? gzipSync(content) : content, { flag: "wx" });
}

async function describeFile(directory: string, file: string): Promise<Artifact> {
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of createReadStream(join(directory, file))) {
    hash.update(chunk);
    bytes += chunk.length;
  }
  return { file, sha256: hash.digest("hex"), bytes };
}

async function verifyFile(directory: string, manifest: Manifest, file: string): Promise<void> {
  const pins = manifest.artifacts.filter(artifact => artifact.file === file);
  if (pins.length !== 1) throw new Error(`Manifest must pin exactly one ${file}.`);
  const { sha256, bytes } = await describeFile(directory, file);
  if (sha256 !== pins[0].sha256 || bytes !== pins[0].bytes) throw new Error(`Artifact verification failed: ${file}`);
}

/** The caller names the type: the file is one this harness wrote, and its bytes are pinned. */
export async function readPinnedJson<T>(directory: string, manifest: Manifest, file: string): Promise<T> {
  await verifyFile(directory, manifest, file);
  const bytes = await readFile(join(directory, file));
  return JSON.parse((file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString());
}

/** Save the manifest last, so that an interrupted run has none. */
export async function saveManifest(
  directory: string, files: readonly string[], details: Omit<Manifest, "artifacts">,
): Promise<void> {
  const artifacts = await Promise.all(files.map(file => describeFile(directory, file)));
  const manifest: Manifest = { ...details, artifacts };
  await saveJson(directory, "manifest.json", { manifest, digest: digest(manifest) });
}

export interface Run { manifest: Manifest; summary: RunSummary }

/** Read a run's manifest and summary. `full` checks every other file too. */
export async function readRun(directory: string, full = false): Promise<Run> {
  const saved: { manifest: Manifest; digest: string } = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"));
  const { manifest } = saved;
  if (manifest.schemaVersion !== 1 || digest(manifest) !== saved.digest) throw new Error("Invalid or altered quality manifest.");
  if (full) for (const { file } of manifest.artifacts) await verifyFile(directory, manifest, file);
  return { manifest, summary: await readPinnedJson(directory, manifest, "summary.json") };
}

/** Read one stream's draws, and check that they are the scheduled ones in order. */
export async function* readDraws(directory: string, manifest: Manifest, profile: string, seed: number): AsyncGenerator<Draw> {
  const file = streamFile(profile, seed);
  await verifyFile(directory, manifest, file);
  const { wordsPerReplicate } = manifest.protocol;
  let index = 0;
  for await (const line of createInterface({ input: createReadStream(join(directory, file)).pipe(createGunzip()) })) {
    const draw: Draw = JSON.parse(line);
    if (draw.profile !== profile || draw.seed !== seed || draw.drawIndex !== index || index >= wordsPerReplicate) {
      throw new Error(`Invalid draw identity or order in ${file}: expected index ${index}.`);
    }
    index++;
    yield draw;
  }
  if (index !== wordsPerReplicate) {
    throw new Error(`Incomplete stream ${file}: expected ${wordsPerReplicate} draws, received ${index}.`);
  }
}
