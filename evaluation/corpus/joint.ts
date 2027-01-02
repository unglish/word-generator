/** Counts letters, lengths and phones over one population of CMU entries. */
import { readFile } from "node:fs/promises";
import { buildReference, CMU_REVISION, CMU_SHA256, sha256, type Counts } from "../review/wordlikeness/model.js";
import {
  CMU_COMPATIBILITY_DEFINITION, CMU_PARSER_VERSION, parseCmuRecords, selectCompatibleCmu, type SelectedCmuEntry,
} from "./cmu.js";

export const JOINT_ENTRY_DIGEST = "d6a702f18c1bc17f7d7b41206d37498ecab0a7712c862f0398c9a8fde7a13d29";
/** The digest of `buildJointReference` on the pinned dictionary, which an independent Python count confirmed. */
export const JOINT_REFERENCE_DIGEST = "3a0e0c9c3eb0ba4990f6607e22946dd2971474d405c10b1246779ee13be534f6";
const JOINT_DEFINITION = {
  id: "cmu-joint-ascii-first-v1",
  population: CMU_COMPATIBILITY_DEFINITION,
  units: "integer-occurrence-counts",
  traversal: "one-traversal-per-selected-spelling; longer-entries-contribute-more-events",
  writtenLength: "ascii-letter-count",
  phoneLength: "validated-cmu-token-count",
  syllableCount: "explicitly-stress-marked-vowel-token-count",
  characterBoundaries: "word-internal; no-boundary-markers",
  labels: "no-POS-familiarity-name-root-dialect-or-token-frequency-annotations",
} as const;
export const PHONE_PROJECTIONS = {
  native: { id: "cmu-original-stress-tokens-v1", loss: "none" },
  base: { id: "cmu-arpabet-base-v1", loss: "vowel-stress-0-1-2-merged" },
} as const;

export type Histogram = Counts;
export type JointReference = ReturnType<typeof buildJointReference>;

export const histogram = (): Histogram => ({ total: 0, counts: {} });
export function addCount(table: Histogram, key: string, count = 1): void {
  table.total += count;
  table.counts[key] = (table.counts[key] ?? 0) + count;
}

/** Names the exact entries, in order, that a table was counted from. */
export const entryDigest = (entries: readonly SelectedCmuEntry[]): string =>
  sha256(JSON.stringify(entries.map(({ line, label, spelling, tokens }) => ({ line, label, spelling, tokens }))));

/** Reads a file and checks that it holds the bytes the repository was built with. */
export async function readPinned(path: string, digest: string): Promise<string> {
  const text = await readFile(path, "utf8");
  if (sha256(text) !== digest) throw new Error(`${path} differs from the pinned file with SHA-256 ${digest}.`);
  return text;
}

export function buildJointReference(text: string) {
  const { entries, excluded } = selectCompatibleCmu(parseCmuRecords(text));
  const characters = { letters: histogram(), bigrams: histogram(), trigrams: histogram() };
  const bySyllables: Record<string, { written: Histogram; phones: Histogram }> = {};
  const lengths = { written: histogram(), phones: histogram(), syllables: histogram(), bySyllables };
  const phones = { native: histogram(), base: histogram(), vowelStress: histogram(), stressPatterns: histogram() };
  for (const entry of entries) {
    const { spelling } = entry;
    for (const [width, table] of [[1, characters.letters], [2, characters.bigrams], [3, characters.trigrams]] as const) {
      for (let i = 0; i + width <= spelling.length; i++) addCount(table, spelling.slice(i, i + width));
    }
    const stress = entry.phones.flatMap(phone => phone.kind === "vowel" ? [String(phone.stress)] : []);
    const syllables = String(stress.length);
    for (const table of [lengths, bySyllables[syllables] ??= { written: histogram(), phones: histogram() }]) {
      addCount(table.written, String(spelling.length));
      addCount(table.phones, String(entry.phones.length));
    }
    addCount(lengths.syllables, syllables);
    addCount(phones.stressPatterns, stress.join(" "));
    for (const mark of stress) addCount(phones.vowelStress, mark);
    for (const phone of entry.phones) {
      addCount(phones.native, phone.raw);
      addCount(phones.base, phone.base);
    }
  }
  return {
    version: JOINT_DEFINITION.id,
    source: { revision: CMU_REVISION, sha256: CMU_SHA256, bytes: Buffer.byteLength(text) },
    parser: CMU_PARSER_VERSION,
    population: { definition: JOINT_DEFINITION, entryDigest: entryDigest(entries), accepted: entries.length, excluded },
    projections: PHONE_PROJECTIONS,
    characters, lengths, phones,
    /** CMU does not annotate syllables; this model infers them. */
    derived: buildReference(text, CMU_REVISION),
  };
}
