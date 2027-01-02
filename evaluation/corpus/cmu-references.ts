/**
 * Write one versioned reference from the pinned CMU dictionary to a new file:
 *
 *   node --import tsx evaluation/corpus/cmu-references.ts length|phoneme|transition|score \
 *     --source PINNED_CMU --out NEW_REFERENCE.json
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { scoreArpabetWords, type ScoreStats } from "../../src/phonotactic/score.js";
import { CMU_SHA256, sha256 } from "../review/wordlikeness/model.js";
import { CMU_COMPATIBILITY_POLICY, parseCmuRecords, selectCompatibleCmu, type SelectedCmuEntry } from "./cmu.js";
import { jsonDigest } from "./identity.js";
import {
  addCount, buildJointReference, entryDigest, histogram, JOINT_REFERENCE_DIGEST, PHONE_PROJECTIONS, readPinned,
  type Histogram, type JointReference,
} from "./joint.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
/** The published reference in evaluation/experiments/cmu-matched-reference, which every build must reproduce. */
const PARENT = {
  version: "cmu-joint-reference-artifact-v1",
  artifactDigest: "f8f5bdd9a083772f76cbb7b9db78ddebb67bcea5fa04afbccfb20f6b0a628862",
  referenceDigest: JOINT_REFERENCE_DIGEST,
  compressedFileSha256: "d7b32d1c6f49edf8211f96db14139086172288f138328d37b41ae144b685a118",
} as const;
const LENGTH_AXES = {
  written: "ascii-letter-count", phones: "validated-cmu-token-count",
  syllables: "explicitly-stress-marked-vowel-token-count", conditional: "syllable-count",
} as const;
const TRANSITION_BOUNDARIES = {
  marker: "#", start: "one-per-selected-entry", end: "one-per-selected-entry",
  traversal: "adjacent-tokens-within-entry; no-cross-entry-pairs; no-boundary-to-boundary-pair",
} as const;
const SCORER = {
  id: "legacy-arpabet-add-one-log2-v1",
  alpha: 1, logBase: 2, vocabularySize: 40,
  boundaries: "one-#-start-and-one-#-end-per-entry",
  normalization: "total-log2-score/(phoneCount+1)",
  aggregate: "equal-entry-weight; sorted-sequential-binary64-sum; upper-middle-median",
  supplementalMax: "maximum-of-all-finite-row-values; not-a-legacy-ScoreStats-field",
} as const;
const SCORE_UNITS = {
  total: "log2-conditional-probability-sum", perTransition: "mean-log2-per-within-word-transition",
  aggregate: "equal-selected-entry-weights",
} as const;

/** Counts each phone with the phone before it. `#` is the edge of a word. */
function transitionTable(entries: readonly SelectedCmuEntry[], view: "raw" | "base") {
  const counts: Record<string, Record<string, number>> = {};
  const rowTotals = histogram();
  const vocabulary = new Set<string>();
  for (const { phones } of entries) {
    let before = "#";
    for (const sound of [...phones.map(phone => phone[view]), "#"]) {
      const row = counts[before] ??= {};
      row[sound] = (row[sound] ?? 0) + 1;
      addCount(rowTotals, before);
      vocabulary.add(sound);
      before = sound;
    }
  }
  return { counts, rowTotals: rowTotals.counts, total: rowTotals.total, vocabulary: [...vocabulary].sort() };
}

const phoneEventsOf = (entries: readonly SelectedCmuEntry[]) => entries.reduce((sum, { phones }) => sum + phones.length, 0);

export function countPhoneTransitions(entries: readonly SelectedCmuEntry[]) {
  return {
    entries: entries.length, entryDigest: entryDigest(entries), phoneEvents: phoneEventsOf(entries),
    native: transitionTable(entries, "raw"), base: transitionTable(entries, "base"),
  };
}

/** Scores every entry with the legacy bigram table, keeping each row and the scorer's own summary. */
export function scoreSelectedEntries(entries: readonly SelectedCmuEntry[]) {
  const batch = scoreArpabetWords(entries.map(({ phones }) => phones.map(phone => phone.base).join(" ")));
  const rows = batch.words.map(({ arpabet, score, perBigram }, ordinal) => {
    const { line, spelling, phones } = entries[ordinal];
    return { ordinal, line, spelling, arpabet, phoneCount: phones.length, transitionCount: phones.length + 1,
      total: score, perTransition: perBigram };
  });
  const withMax = (stats: ScoreStats, values: number[]) =>
    ({ ...stats, max: values.reduce((max, value) => Math.max(max, value), -Infinity) });
  const phoneEvents = phoneEventsOf(entries);
  return {
    entryDigest: entryDigest(entries),
    accounting: { selected: entries.length, scored: rows.length, invalid: 0, dropped: 0 },
    phoneEvents, transitionEvents: phoneEvents + rows.length, rows,
    summary: {
      total: withMax(batch.total, rows.map(row => row.total)),
      perTransition: withMax(batch.perBigram, rows.map(row => row.perTransition)),
    },
  };
}

/** Renames phones to the generator's legacy IPA labels. */
function projectPhones(base: Histogram, mapping: Record<string, string>) {
  const mapped = histogram(), unmapped = histogram();
  for (const [phone, count] of Object.entries(base.counts)) {
    addCount(mapping[phone] ? mapped : unmapped, mapping[phone] ?? phone, count);
  }
  return { id: "cmu-base-to-legacy-ipa-v1", mapping,
    losses: "stress-already-removed; legacy-IPA-labels-do-not-establish-phonemic-or-dialect-equivalence",
    inputEvents: base.total, mapped, unmapped };
}

async function readSource(path: string) {
  const content = await readFile(resolve(ROOT, path), "utf8");
  return { path, content, sha256: sha256(content) };
}

async function describe(reference: JointReference) {
  const { source, parser, population } = reference;
  return { source, parser, population, policy: CMU_COMPATIBILITY_POLICY, parentReference: PARENT,
    license: await readSource("evaluation/review/wordlikeness/artifacts/CMUDICT-LICENSE.txt") };
}

/** What each kind of reference holds, besides the description they share. */
const KINDS = {
  length: async ({ lengths }: JointReference) => ({
    version: "cmu-length-reference-artifact-v1", units: "integer-selected-entry-counts", axes: LENGTH_AXES, lengths,
  }),
  phoneme: async ({ phones: { native, base } }: JointReference) => {
    const normalization = await readSource("data/cmu/phoneme-normalization.json");
    return {
      version: "cmu-phoneme-reference-artifact-v1", units: "integer-phone-occurrences", normalization,
      phones: {
        native: { projection: PHONE_PROJECTIONS.native, ...native },
        base: { projection: PHONE_PROJECTIONS.base, ...base },
        comparison: projectPhones(base, JSON.parse(normalization.content).arpabetToIpa),
      },
    };
  },
  transition: async (_reference: JointReference, entries: readonly SelectedCmuEntry[]) => ({
    version: "cmu-phone-transition-reference-artifact-v1", units: "integer-phone-transition-occurrences",
    boundaries: TRANSITION_BOUNDARIES, projections: PHONE_PROJECTIONS, transitions: countPhoneTransitions(entries),
  }),
  score: async (_reference: JointReference, entries: readonly SelectedCmuEntry[]) => ({
    version: "cmu-legacy-score-reference-artifact-v1", projection: PHONE_PROJECTIONS.base, scorer: SCORER,
    units: SCORE_UNITS, scores: scoreSelectedEntries(entries),
  }),
};
export type ReferenceKind = keyof typeof KINDS;
const isKind = (kind: string | undefined): kind is ReferenceKind => kind !== undefined && Object.hasOwn(KINDS, kind);

export async function createReference(kind: ReferenceKind, reference: JointReference, entries: readonly SelectedCmuEntry[]) {
  const artifact = { ...await describe(reference), ...await KINDS[kind](reference, entries) };
  return { digest: jsonDigest(artifact), artifact };
}

async function main() {
  const { positionals: [kind], values: { source, out } } = parseArgs({
    allowPositionals: true, options: { source: { type: "string" }, out: { type: "string" } },
  });
  if (!isKind(kind) || !source || !out) {
    throw new Error(`Use ${Object.keys(KINDS).join("|")} --source PINNED_CMU --out NEW_REFERENCE.json`);
  }
  const text = await readPinned(source, CMU_SHA256);
  const reference = buildJointReference(text);
  if (jsonDigest(reference) !== JOINT_REFERENCE_DIGEST) throw new Error("The counts differ from the published CMU reference.");
  const envelope = await createReference(kind, reference, selectCompatibleCmu(parseCmuRecords(text)).entries);
  await writeFile(out, JSON.stringify(envelope) + "\n", { flag: "wx" });
  console.log(JSON.stringify({ artifact: out, digest: envelope.digest, entries: reference.population.accepted }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
