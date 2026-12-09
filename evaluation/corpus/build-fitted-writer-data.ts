/**
 * Fit the writer table from the aligned audited roots (#604 W4).
 *
 *   npm run fit:writer-tables -- --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out PATH]
 *
 * Runs the aligner as `npm run align:writer-roots` does and counts its output
 * with `fitWriterTable`. The table records the aligner version, the SHA-256 of
 * the aligned corpus (the bytes of that tool's `aligned.jsonl`) and the input
 * pins. Writes `src/core/writers/data/fitted-writer-v1.json` by default.
 */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { FITTED_WRITER_TABLE_VERSION, type FittedWriterTable } from "../../src/core/writers/fitted-writer-data.js";
import { sha256 } from "../review/wordlikeness/model.js";
import { X5_POPULATION } from "./syllabified-population.js";
import { ALIGNMENT_VERSION, fitAligner } from "./writer-alignment.js";
import { alignRoots, formatAlignedCorpus, rootSounds } from "./writer-alignment-corpus.js";
import { fitWriterTable } from "./writer-fit.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({ options: {
  source: { type: "string" }, "phase-one": { type: "string" },
  out: { type: "string", default: "src/core/writers/data/fitted-writer-v1.json" },
} });
if (!values.source || !values["phase-one"]) throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out PATH]");

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const inputs = roots.usable.map(rootSounds);
const { aligned } = alignRoots(inputs, fitAligner(inputs));
const table: FittedWriterTable = {
  version: FITTED_WRITER_TABLE_VERSION,
  source: {
    alignment: ALIGNMENT_VERSION,
    alignedDigest: sha256(formatAlignedCorpus(aligned)),
    cmu: X5_POPULATION.cmu,
    phaseOne: X5_POPULATION.phaseOne,
    codaAudit: X5_POPULATION.codaAudit,
    roots: aligned.length,
    weighting: "one vote per aligned audited root",
  },
  ...fitWriterTable(aligned),
};
await writeFile(values.out, `${JSON.stringify(table)}\n`);
console.log(JSON.stringify({
  out: values.out, roots: aligned.length,
  sounds: Object.keys(table.sounds).length, sequences: Object.keys(table.sequences).length,
}));
