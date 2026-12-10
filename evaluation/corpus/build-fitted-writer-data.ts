/**
 * Fit the writer tables from the aligned audited roots (#604 W4).
 *
 *   npm run fit:writer-tables -- --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out-dir DIR]
 *
 * Runs the aligner as `npm run align:writer-roots` does and counts its output
 * with `fitWriterTable`, `fitPairBigramTable`, `fitPairTrigramTable` and
 * `fitPairJoinTable`, which leave out the same roots (`isLeftOutOfFit`). Each table records the
 * aligner version, the SHA-256 of the aligned corpus (the bytes of that tool's
 * `aligned.jsonl`), the input pins, the roots it was fitted from and the roots
 * left out. Writes
 * `fitted-writer-v1.json`, `fitted-pair-bigram-v2.json`,
 * `fitted-pair-trigram-v2.json` and `fitted-pair-join-v1.json` into
 * `src/core/writers/data/` by default.
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  FITTED_PAIR_BIGRAM_TABLE_VERSION, type FittedPairBigramTable,
} from "../../src/core/writers/fitted-pair-bigram-data.js";
import {
  FITTED_PAIR_JOIN_TABLE_VERSION, type FittedPairJoinTable,
} from "../../src/core/writers/fitted-pair-join-data.js";
import {
  FITTED_PAIR_TRIGRAM_TABLE_VERSION, type FittedPairTrigramTable,
} from "../../src/core/writers/fitted-pair-trigram-data.js";
import {
  FITTED_WRITER_TABLE_VERSION, type FittedTableSource, type FittedWriterTable,
} from "../../src/core/writers/fitted-writer-data.js";
import { sha256 } from "../review/wordlikeness/model.js";
import { X5_POPULATION } from "./syllabified-population.js";
import { ALIGNMENT_VERSION, fitAligner } from "./writer-alignment.js";
import { alignRoots, formatAlignedCorpus, rootSounds } from "./writer-alignment-corpus.js";
import {
  fitPairBigramTable, fitPairJoinTable, fitPairTrigramTable, fitWriterTable, isLeftOutOfFit, LEFT_OUT_RULE,
} from "./writer-fit.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({ options: {
  source: { type: "string" }, "phase-one": { type: "string" },
  "out-dir": { type: "string", default: "src/core/writers/data" },
} });
if (!values.source || !values["phase-one"]) throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out-dir DIR]");

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const inputs = roots.usable.map(rootSounds);
const { aligned } = alignRoots(inputs, fitAligner(inputs));
const leftOut = aligned.filter(isLeftOutOfFit);
const source: FittedTableSource = {
  alignment: ALIGNMENT_VERSION,
  alignedDigest: sha256(formatAlignedCorpus(aligned)),
  cmu: X5_POPULATION.cmu,
  phaseOne: X5_POPULATION.phaseOne,
  codaAudit: X5_POPULATION.codaAudit,
  roots: aligned.length - leftOut.length,
  leftOut: { rule: LEFT_OUT_RULE, roots: leftOut.length },
  weighting: "one vote per aligned audited root",
};
const table: FittedWriterTable = { version: FITTED_WRITER_TABLE_VERSION, source, ...fitWriterTable(aligned) };
const bigram: FittedPairBigramTable = { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, ...fitPairBigramTable(aligned) };
const trigram: FittedPairTrigramTable = {
  version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, ...fitPairTrigramTable(aligned, bigram.pairs),
};
const joins: FittedPairJoinTable = { version: FITTED_PAIR_JOIN_TABLE_VERSION, source, ...fitPairJoinTable(aligned) };
const outputs = {
  [`${table.version}.json`]: table, [`${bigram.version}.json`]: bigram, [`${trigram.version}.json`]: trigram,
  [`${joins.version}.json`]: joins,
};
for (const [name, content] of Object.entries(outputs)) await writeFile(join(values["out-dir"], name), `${JSON.stringify(content)}\n`);
console.log(JSON.stringify({
  outDir: values["out-dir"], roots: aligned.length - leftOut.length, leftOut: leftOut.map(({ spelling }) => spelling),
  sounds: Object.keys(table.sounds).length, sequences: Object.keys(table.sequences).length,
  pairs: bigram.pairs.length - 1, bigrams: bigram.follows.reduce((sum, next) => sum + next.length / 2, 0),
  trigramHistories: trigram.follows.length, trigrams: trigram.follows.reduce((sum, next) => sum + next.length / 2, 0),
  joinWindows: Object.keys(joins.windows).length,
  joinContexts: Object.values(joins.windows).reduce((sum, contexts) => sum + Object.keys(contexts).length, 0),
}));
