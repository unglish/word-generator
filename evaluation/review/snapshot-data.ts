import { createHash } from "node:crypto";
import type { Word } from "../../src/types.js";
import { supportedRubric } from "./protocol.js";
import type { Json, Manifest, Snapshot } from "./model.js";

/** Plain JSON with sorted keys, so that equal values give equal text. Keeps Maps and regular expressions readable. */
export function canonical(value: unknown): Json {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value instanceof RegExp) return { $type: "RegExp", source: value.source, flags: value.flags };
  if (Array.isArray(value)) return value.map(canonical);
  if (value instanceof Map) {
    const entries = [...value].map(canonical);
    const key = (entry: Json) => JSON.stringify(Array.isArray(entry) ? entry[0] : entry);
    return { $type: "Map", entries: entries.sort((a, b) => key(a).localeCompare(key(b), "en")) };
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).filter(([, item]) => item !== undefined);
    return Object.fromEntries(entries.sort(([a], [b]) => compareStrings(a, b)).map(([key, item]) => [key, canonical(item)]));
  }
  throw new Error(`Cannot snapshot value of type ${typeof value}`);
}

export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : Number(a > b);
}

export function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}

/** Identifies each word by the study's whole content and the word's place in it. */
export function sealSnapshot(manifest: Manifest, words: Word[]): Snapshot {
  const hash = digest({ manifest, words });
  return {
    manifest,
    digest: hash,
    samples: words.map((word, draw_index) => ({
      id: digest([hash, draw_index]), study_id: manifest.study_id, draw_index, spelling: word.written.clean, word,
    })),
  };
}

export function validateSnapshot({ manifest, digest: hash, samples }: Snapshot): void {
  const expected = sealSnapshot(manifest, samples.map(sample => sample.word));
  if (!supportedRubric(manifest.rubric) || samples.length !== manifest.sample_count || hash !== expected.digest
    || digest(samples) !== digest(expected.samples)
    || digest(manifest.generator.source_files) !== manifest.generator.source_digest)
    throw new Error("Invalid snapshot manifest, words or digest.");
}
