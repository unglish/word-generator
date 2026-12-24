/**
 * Fit the root stress table from the aligned audited roots.
 *
 *   npm run fit:stress-table -- --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out FILE]
 */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
  FITTED_STRESS_TABLE_VERSION, type FittedStressTableFile,
} from "../../src/core/fitted-stress-data.js";
import { sha256 } from "../review/wordlikeness/model.js";
import { fitStressTable } from "./stress-fit.js";
import { X5_POPULATION } from "./syllabified-population.js";
import { ALIGNMENT_VERSION, fitAligner } from "./writer-alignment.js";
import { alignRoots, formatAlignedCorpus, rootSounds } from "./writer-alignment-corpus.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({ options: {
  source: { type: "string" }, "phase-one": { type: "string" },
  out: { type: "string", default: `src/config/data/american/${FITTED_STRESS_TABLE_VERSION}.json` },
} });
if (!values.source || !values["phase-one"]) throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out FILE]");

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const inputs = roots.usable.map(rootSounds);
const { aligned } = alignRoots(inputs, fitAligner(inputs));
const { patterns, nuclei, finalSingleOnsets, finalOnsetsByContext, finalSchwaCodas, roots: fitted, leftOut } = fitStressTable(aligned);
const table: FittedStressTableFile = {
  version: FITTED_STRESS_TABLE_VERSION,
  source: {
    alignment: ALIGNMENT_VERSION,
    alignedDigest: sha256(formatAlignedCorpus(aligned)),
    cmu: X5_POPULATION.cmu,
    phaseOne: X5_POPULATION.phaseOne,
    codaAudit: X5_POPULATION.codaAudit,
    roots: fitted,
    leftOut,
    weighting: "one vote per aligned audited root",
  },
  patterns,
  nuclei,
  finalSingleOnsets,
  finalOnsetsByContext,
  finalSchwaCodas,
};
await writeFile(values.out, `${JSON.stringify(table)}\n`);
console.log(JSON.stringify({
  out: values.out, aligned: aligned.length, roots: fitted, leftOut,
  patterns: Object.fromEntries(Object.entries(patterns).map(([count, counted]) => [count, Object.keys(counted).length])),
  nuclei: Object.fromEntries(Object.entries(nuclei).map(([position, counted]) => [position, Object.keys(counted).length])),
}));
