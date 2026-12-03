/**
 * From the repository root, fetch archive/pr-574 and archive/issue-587, then run
 * node --import tsx evaluation/corpus/build-sound-first-data.ts [--out path]
 *
 * E2 counted each entire vowel-to-vowel window in the flat audited pronunciation,
 * once per retained surface. #587 froze the onset inventory observed initially in
 * at least three distinct audited stems (plus empty). The two populations have
 * different weights. Medial onset/rime counts and supplied splits are unused.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { LEGACY_ENGLISH_IDENTITIES } from "../../src/phonology/identity.js";
import type { FitRawCounts } from "./fit-tables.js";

function readArchive(ref: string, sha256: string): string {
  const bytes = execFileSync("git", ["show", ref]);
  const text = ref.endsWith(".gz") ? gunzipSync(bytes).toString("utf8") : bytes.toString("utf8");
  if (createHash("sha256").update(text).digest("hex") !== sha256) {
    throw new Error(`Archived input failed its SHA-256 check: ${ref}`);
  }
  return text;
}

const counts: FitRawCounts = JSON.parse(readArchive(
  "archive/pr-574:evaluation/experiments/e2-vowel-neighbor-fit/counts-surface.json.gz",
  "26250b52492d0f6cf14920db98ff6d8e6552438c971b3c5f825ad00a690fc306",
));
const sourceOnsets: string[] = JSON.parse(readArchive(
  "archive/issue-587:evaluation/experiments/issue-587/audited-onsets.json",
  "13e7ae0617996a6dcdca562b0641db953b9eda99a9be8567232e8224a4021004",
));

const consonants = new Map(LEGACY_ENGLISH_IDENTITIES
  .filter(phone => phone.kind === "consonant")
  .map(phone => [phone.legacyArpabet, phone.sound]));
const auditedOnsets = sourceOnsets.map(onset => onset && onset.split(" ").map(code => {
  const sound = consonants.get(code);
  if (sound === undefined) throw new Error(`Unknown onset consonant: ${code}`);
  return sound;
}).join(" ")).sort();

const weights = new Map<string, number>();
for (const [event, weight] of Object.entries(counts.neighbor.interlude.counts)) {
  const match = /^[012]>[012]\|(\S+) \[([^\]]*)\] (\S+)$/.exec(event);
  if (!match) throw new Error(`Unrecognized E2 vowel-to-vowel event: ${event}`);
  const [, leftVowel, consonantRun, rightVowel] = match;
  const window = [leftVowel, consonantRun, rightVowel].filter(Boolean).join(" ");
  weights.set(window, (weights.get(window) ?? 0) + weight);
}
const transitions = Object.fromEntries([...weights].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
const { values } = parseArgs({ options: {
  out: { type: "string", default: "src/core/engines/data/sound-first-v1.json" },
} });
await writeFile(values.out, JSON.stringify({ auditedOnsets, transitions }, null, 2) + "\n");
