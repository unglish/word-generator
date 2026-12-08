/**
 * Align each audited root's sounds with its letters and count letter groups (#604 W3).
 *
 *   npm run align:writer-roots -- --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json --out NEW_DIRECTORY
 *
 * Writes `aligned.jsonl`, `counts.json` and `report.md` into a new directory.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { graphemes } from "../../src/elements/graphemes/index.js";
import { git } from "../quality/git.js";
import { E2_FITTING_ASSUMPTION } from "./fit-assumption.js";
import { FOLD_COUNT, FOLD_KEY } from "./real-word-score.js";
import { X5_POPULATION } from "./syllabified-population.js";
import { CMU_ROOT_SYLLABIFICATION_V1 } from "./syllabified-reference.js";
import { cmuLegacyEnglishAdapter } from "./variety-adapter.js";
import { ALIGNMENT_LIMITS, ALIGNMENT_VERSION, fitAligner } from "./writer-alignment.js";
import {
  alignRoots, countTables, formatAlignedCorpus, formatAlignmentReport, hasAlignment, rootSounds,
} from "./writer-alignment-corpus.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({ options: { source: { type: "string" }, "phase-one": { type: "string" }, out: { type: "string" } } });
if (!values.source || !values["phase-one"] || !values.out) {
  throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json --out NEW_DIRECTORY");
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const inputs = roots.usable.map(rootSounds);
const model = fitAligner(inputs);
const { aligned, unaligned } = alignRoots(inputs, model);
const tighter = (limits: { maxLetters: number; maxSounds: number }) =>
  inputs.filter(input => !hasAlignment(input, limits)).map(input => input.letters);
const { ah, er } = E2_FITTING_ASSUMPTION;
const preamble = [
  `- **Version.** \`${ALIGNMENT_VERSION}\` at revision \`${git(root, "rev-parse", "HEAD")}\`.`,
  `- **Inputs.** CMUdict SHA-256 \`${X5_POPULATION.cmu}\`, Phase 1 root ledger digest \`${X5_POPULATION.phaseOne}\`, root coda audit \`${X5_POPULATION.codaAudit}\`.`,
  `- **Population.** ${roots.population} audited roots, one vote each, with their first CMU pronunciation, as the [writer real-word score](cmu-writer-real-word-score.md) loads them. ${roots.usable.length} syllabify and map.`,
  `- **Syllables.** \`${CMU_ROOT_SYLLABIFICATION_V1.policy}\` (\`${CMU_ROOT_SYLLABIFICATION_V1.version}\`).`,
  `- **Sounds.** The \`${cmuLegacyEnglishAdapter.descriptor.version}\` adapter with the E2 fitting identity: ${Object.entries({ ...ah.mapping, ...er.mapping }).map(([token, sound]) => `${token} → /${sound}/`).join(", ")}, OW → /əʊ/. A one-syllable root takes primary stress.`,
  `- **Folds.** \`foldOf\`: the first four bytes of SHA-256 of \`${FOLD_KEY}:<spelling>\`, modulo ${FOLD_COUNT}.`,
];
const report = formatAlignmentReport({
  preamble, model, population: roots.population, aligned,
  unaligned: [...roots.unusable, ...unaligned],
  tighterLimits: {
    maxLetters: tighter({ ...ALIGNMENT_LIMITS, maxLetters: ALIGNMENT_LIMITS.maxLetters - 1 }),
    maxSounds: tighter({ ...ALIGNMENT_LIMITS, maxSounds: ALIGNMENT_LIMITS.maxSounds - 1 }),
  },
  inventory: new Set(graphemes.map(grapheme => `${grapheme.form}\t${grapheme.phoneme}`)),
});

await mkdir(values.out);
await writeFile(join(values.out, "aligned.jsonl"), formatAlignedCorpus(aligned), { flag: "wx" });
await writeFile(join(values.out, "counts.json"), JSON.stringify(countTables(aligned)) + "\n", { flag: "wx" });
await writeFile(join(values.out, "report.md"), report, { flag: "wx" });
console.log(JSON.stringify({ out: values.out, aligned: aligned.length, unaligned: roots.unusable.length + unaligned.length }));
