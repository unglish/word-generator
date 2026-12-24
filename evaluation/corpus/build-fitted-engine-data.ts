/**
 * Build compact runtime tables for #555 E3 / #640 ST4 fitted engines from the
 * X5 mapped-roots reference.
 *
 * Keeps stress labels (`P`, `S`, `U`) on rimes and onset→nucleus tables, gives
 * primary-stressed monosyllables their own `mono` / `mono:P` tables, splits the
 * root-final rimes by root length, counts whole endings
 * of long roots, vowel pairs and the vowels after each onset, and drops unused
 * bake-off marginals.
 *
 * Usage:
 *   npm run fit:engine-tables -- --mapped-roots /tmp/e3-fit/mapped-roots.jsonl
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { fitEngineTables } from "./engine-fit.js";
import type { MappedRootRow } from "./fit-tables.js";
import { jsonDigest } from "./identity.js";

const DEFAULT_OUT = "src/config/data/american/e2-engine-tables-v2.json";
const DEFAULT_MIRROR = "data/fitted/e2-engine-tables-v2.json";

async function loadMappedRoots(path: string): Promise<{ roots: MappedRootRow[]; digest: string }> {
  const raw = await readFile(path);
  const text = path.endsWith(".gz") ? gunzipSync(raw).toString("utf8") : raw.toString("utf8");
  const digest = createHash("sha256").update(text).digest("hex");
  const roots: MappedRootRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    roots.push(JSON.parse(line) as MappedRootRow);
  }
  return { roots, digest };
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      "mapped-roots": { type: "string" },
      weighting: { type: "string", default: "distinct" },
      out: { type: "string" },
      mirror: { type: "string" },
    },
  });
  if (!values["mapped-roots"]) {
    throw new Error("--mapped-roots is required.");
  }
  const weighting = values.weighting;
  if (weighting !== "distinct" && weighting !== "surface") {
    throw new Error(`--weighting must be "distinct" or "surface" (got "${weighting}").`);
  }

  const mappedPath = resolve(values["mapped-roots"]);
  const { roots, digest } = await loadMappedRoots(mappedPath);
  const tables = fitEngineTables(roots, digest, weighting);

  const outPath = resolve(values.out ?? DEFAULT_OUT);
  const payload = `${JSON.stringify(tables)}\n`;
  await writeFile(outPath, payload);
  const mirrorRaw = values.mirror !== undefined ? values.mirror : values.out === undefined ? DEFAULT_MIRROR : "";
  const mirrorPath = mirrorRaw ? resolve(mirrorRaw) : undefined;
  if (mirrorPath && mirrorPath !== outPath) await writeFile(mirrorPath, payload);

  const sizes = {
    onsetByPos: Object.fromEntries(Object.entries(tables.onsetByPos).map(([k, v]) => [k, v.length])),
    rimeByPos: Object.fromEntries(Object.entries(tables.rimeByPos).map(([k, v]) => [k, v.length])),
    rimeByPosStress: Object.fromEntries(Object.entries(tables.rimeByPosStress).map(([k, v]) => [k, v.length])),
    onsetByPrevKeys: Object.keys(tables.onsetByPrev).length,
    nucleusByOnsetKeys: Object.keys(tables.nucleusByOnset).length,
    nucleusByOnsetStressKeys: Object.keys(tables.nucleusByOnsetStress).length,
  };
  process.stdout.write(
    `${JSON.stringify({ out: outPath, mirror: mirrorPath ?? null, digest: jsonDigest(tables), sizes }, null, 2)}\n`,
  );
}

await main();
