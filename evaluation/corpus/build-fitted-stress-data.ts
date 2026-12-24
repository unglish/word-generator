/**
 * Fit the root stress table from the aligned audited roots.
 *
 *   npm run fit:stress-table -- --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out FILE]
 */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { FITTED_STRESS_TABLE_VERSION } from "../../src/core/fitted-stress-data.js";
import { fitStressFile } from "./stress-fit.js";
import { AUDITED_ROOT_PINS } from "./syllabified-population.js";
import { fitAligner } from "./writer-alignment.js";
import { alignRoots, rootSounds } from "./writer-alignment-corpus.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({ options: {
  source: { type: "string" }, "phase-one": { type: "string" },
  out: { type: "string", default: `src/config/data/american/${FITTED_STRESS_TABLE_VERSION}.json` },
} });
if (!values.source || !values["phase-one"]) throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out FILE]");

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const inputs = roots.usable.map(rootSounds);
const { aligned } = alignRoots(inputs, fitAligner(inputs));
const table = fitStressFile(aligned, AUDITED_ROOT_PINS);
await writeFile(values.out, `${JSON.stringify(table)}\n`);
const { source, patterns, nuclei } = table;
console.log(JSON.stringify({
  out: values.out, aligned: aligned.length, roots: source.roots, leftOut: source.leftOut,
  patterns: Object.fromEntries(Object.entries(patterns).map(([count, counted]) => [count, Object.keys(counted).length])),
  nuclei: Object.fromEntries(Object.entries(nuclei).map(([position, counted]) => [position, Object.keys(counted).length])),
}));
