/**
 * Fit the writer tables from the aligned audited roots.
 *
 *   npm run fit:writer-tables -- --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out-dir DIR]
 *
 * Writes `fitted-pair-bigram-v2.json`, `fitted-pair-trigram-v2.json`, and
 * `fitted-pair-join-v1.json` into `src/config/data/american/` by default.
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { AUDITED_ROOT_PINS } from "./syllabified-population.js";
import { fitAligner } from "./writer-alignment.js";
import { alignRoots, rootSounds } from "./writer-alignment-corpus.js";
import { fitSpellings, isLeftOutOfFit, withDoubledC } from "./writer-fit.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({
  options: {
    source: { type: "string" },
    "phase-one": { type: "string" },
    "out-dir": { type: "string", default: "src/config/data/american" },
  },
});
if (!values.source || !values["phase-one"]) {
  throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json [--out-dir DIR]");
}

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const inputs = roots.usable.map(rootSounds);
const { aligned } = alignRoots(inputs, fitAligner(inputs));
const tables = fitSpellings(aligned, AUDITED_ROOT_PINS);
const { bigrams, trigrams, joins } = tables;
for (const table of Object.values(tables)) {
  await writeFile(join(values["out-dir"], `${table.version}.json`), `${JSON.stringify(table)}\n`);
}
console.log(JSON.stringify({
  outDir: values["out-dir"],
  roots: bigrams.source.roots,
  leftOut: aligned.filter(isLeftOutOfFit).map(({ spelling }) => spelling),
  corrected: aligned.filter(root => withDoubledC(root) !== root).map(({ spelling }) => spelling),
  pairs: bigrams.pairs.length - 1,
  bigrams: bigrams.follows.reduce((sum, next) => sum + next.length / 2, 0),
  trigramHistories: trigrams.follows.length,
  trigrams: trigrams.follows.reduce((sum, next) => sum + next.length / 2, 0),
  joinWindows: Object.keys(joins.windows).length,
  joinContexts: Object.values(joins.windows).reduce((sum, contexts) => sum + Object.keys(contexts).length, 0),
}));
