/**
 * From the repository root, fetch archive/pr-568, then run
 * node --import tsx evaluation/corpus/build-sound-first-data.ts [--out path] [--positions-out path]
 *
 * Every window in the flat mapped pronunciation casts one vote per retained
 * surface. For roots with at least three nuclei, record whether its right vowel
 * is internal or final. Count word-initial onsets once per distinct audited stem.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { fitIdentity, type MappedRootRow } from "./fit-tables.js";
import { CMU_ROOT_SYLLABIFICATION_V1 } from "./syllabified-reference.js";

const { values } = parseArgs({ options: {
  out: { type: "string", default: "src/core/engines/data/sound-first-v1.json" },
  "positions-out": { type: "string" },
} });
const source = "archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz";
const roots = gunzipSync(execFileSync("git", ["show", source], { maxBuffer: 8 * 1024 * 1024 }));
const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
if (sha256(roots) !== "11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308") {
  throw new Error(`Archived input failed its SHA-256 check: ${source}`);
}
const initialOnsets = new Map<string, number>();
const pooled = new Map<string, number>();
const internal = new Map<string, number>();
const final = new Map<string, number>();
function add(counts: Map<string, number>, key: string, weight: number) {
  counts.set(key, (counts.get(key) ?? 0) + weight);
}

for (const line of roots.toString("utf8").trimEnd().split("\n")) {
  const { phones, surfaces }: Pick<MappedRootRow, "phones" | "surfaces"> = JSON.parse(line);
  const sounds = phones.map(phone => {
    const id = fitIdentity(phone);
    if (id === null) throw new Error(`Unmapped audited phone: ${phone.raw}`);
    return id;
  });
  const nuclei = phones.flatMap((phone, index) => phone.kind === "vowel" ? [index] : []);
  if (!nuclei.length) throw new Error("Expected a vowel in each audited pronunciation");
  add(initialOnsets, sounds.slice(0, nuclei[0]).join(" "), 1);
  for (let i = 1; i < nuclei.length; i++) {
    const window = sounds.slice(nuclei[i - 1], nuclei[i] + 1).join(" ");
    add(pooled, window, surfaces.length);
    if (nuclei.length >= 3) add(i === nuclei.length - 1 ? final : internal, window, surfaces.length);
  }
}

function sorted(counts: ReadonlyMap<string, number>) {
  return Object.fromEntries([...counts].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}
const { minimum } = CMU_ROOT_SYLLABIFICATION_V1.onsetSupport;
const auditedOnsets = [...initialOnsets].filter(([onset, count]) => !onset || count >= minimum).map(([onset]) => onset).sort();
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const original = json({ auditedOnsets, transitions: sorted(pooled) });
// Prove the new extraction reproduces the original E2 / #587 control byte for byte.
if (sha256(original) !== "688ceb2653287f7d8bbef453670d0121bb2de8356e298eeaa018ae1ee80b37a6") {
  throw new Error("Audited input failed to reproduce the original pooled sound-first bundle");
}
const positionsOut = values["positions-out"] ?? join(dirname(values.out), "sound-first-positions-v1.json");
if (resolve(values.out) === resolve(positionsOut)) {
  throw new Error("The pooled and positional tables need different output paths");
}
await writeFile(values.out, original);
await writeFile(positionsOut, json({ internal: sorted(internal), final: sorted(final) }));
