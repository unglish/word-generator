/**
 * Score the writer on real dictionary roots (#604 W2).
 *
 *   npm run score:writer-real-words -- \
 *     --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json --out NEW_REPORT.md [--replicates 5] [--writer WRITER_ID]
 */
import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { englishConfig } from "../../src/config/english.js";
import type { Syllable } from "../../src/types.js";
import { DEFAULT_WRITER_ID } from "../../src/config/builtin-ids.js";
import { createSeededRng } from "../../src/utils/random.js";
import { git } from "../quality/git.js";
import { readSpellings } from "../quality/uci/reference.js";
import { E2_FITTING_ASSUMPTION } from "./fit-assumption.js";
import { createRootSpeller } from "./real-word-writer.js";
import {
  formatReport, hasReducedVowel, REAL_WORD_SCORE_VERSION, REDUCED_VOWEL, scoreRealWords,
  trigramReference, type ScoringTarget,
} from "./real-word-score.js";
import { X5_POPULATION } from "./syllabified-population.js";
import { CMU_ROOT_SYLLABIFICATION_V1 } from "./syllabified-reference.js";
import { cmuLegacyEnglishAdapter } from "./variety-adapter.js";
import { loadWriterRoots } from "./writer-roots.js";

const { values } = parseArgs({
  options: {
    source: { type: "string" }, "phase-one": { type: "string" }, out: { type: "string" },
    replicates: { type: "string", default: "5" },
    writer: { type: "string" },
  },
});
if (!values.source || !values["phase-one"] || !values.out) {
  throw new Error("Use --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json --out NEW_REPORT.md [--replicates N] [--writer ID]");
}
const replicates = Number(values.replicates);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const roots = await loadWriterRoots(values.source, values["phase-one"]);
const reference = trigramReference(await readSpellings());
for (const { spelling } of [...roots.usable, ...roots.unusable]) {
  if (!reference.spellings.has(spelling)) throw new Error(`Audited root ${spelling} is not an ordinary spelling.`);
}

interface RootTarget extends ScoringTarget { syllables: Syllable[] }
const targets: RootTarget[] = [];
const unscored: Record<string, number> = {};
for (const { reason } of roots.unusable) unscored[reason] = (unscored[reason] ?? 0) + 1;
const pronunciations = new Map<string, number>();
for (const { spelling, syllables } of roots.usable) {
  targets.push({ spelling, syllableCount: syllables.length, reducedVowel: hasReducedVowel(syllables), syllables });
  const key = syllables.map(s => `${s.stress ?? ""}${[...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound).join(" ")}`).join(".");
  pronunciations.set(key, (pronunciations.get(key) ?? 0) + 1);
}

// The config names the writer; `--writer` scores another registered one on the same English data.
const config = values.writer ? { ...englishConfig, spelling: { ...englishConfig.spelling, writer: values.writer } } : englishConfig;
const writerId = config.spelling.writer ?? DEFAULT_WRITER_ID;
const spell = createRootSpeller(config);
const result = scoreRealWords(targets, reference, (target, seed) => spell(target.syllables, createSeededRng(seed)), replicates);
const sharedPronunciation = [...pronunciations.values()].filter(count => count > 1).reduce((sum, count) => sum + count, 0);
const { ah, er } = E2_FITTING_ASSUMPTION;
const preamble = [
  `- **Version.** \`${REAL_WORD_SCORE_VERSION}\` at revision \`${git(root, "rev-parse", "HEAD")}\`.`,
  `- **Writer.** \`${writerId}\`, built from \`englishConfig\` through the writer seam by \`createRootSpeller\` in \`evaluation/corpus/real-word-writer.ts\`. Each root is spelled as a bare lexical root, without root selection, medial onset doubling, gap spellings, affixes or the root rime check.`,
  `- **Inputs.** CMUdict SHA-256 \`${X5_POPULATION.cmu}\`, Phase 1 root ledger digest \`${X5_POPULATION.phaseOne}\`, root coda audit \`${X5_POPULATION.codaAudit}\`, and the ${reference.spellings.size} spellings in \`data/cmu/ordinary/spellings.txt\`.`,
  `- **Population.** ${roots.population} audited roots, one vote each, with their first CMU pronunciation. ${targets.length} are scored. Unscored: ${Object.keys(unscored).length ? Object.entries(unscored).sort().map(([reason, count]) => `${reason} ${count}`).join(", ") : "none"}.`,
  `- **Syllables.** \`${CMU_ROOT_SYLLABIFICATION_V1.policy}\` (\`${CMU_ROOT_SYLLABIFICATION_V1.version}\`), the syllabifier in \`evaluation/corpus/syllabified-reference.ts\`.`,
  `- **Sounds.** The \`${cmuLegacyEnglishAdapter.descriptor.version}\` adapter with the E2 fitting identity: ${Object.entries({ ...ah.mapping, ...er.mapping }).map(([token, sound]) => `${token} → /${sound}/`).join(", ")}, OW → /əʊ/. CMU stress 1 and 2 become \`ˈ\` and \`ˌ\`; stress 0 leaves the syllable unmarked. A one-syllable root takes \`ˈ\`, as every generated monosyllable does.`,
  `- **Reduced vowels.** An AH0 reaches the writer as an unstressed /${REDUCED_VOWEL}/. Other unstressed vowels keep their full identity with no stress mark, and are not counted as reduced. A root is "with a reduced vowel" when any nucleus is /${REDUCED_VOWEL}/. WX3 in #604 decides what the writer should see instead.`,
  `- **Shared pronunciations.** ${sharedPronunciation} scored roots share their mapped sounds and stress with another root.`,
  `- **Replicates.** ${replicates}.`,
];
await writeFile(values.out, formatReport(result, preamble), { flag: "wx" });
console.log(JSON.stringify({ out: values.out, scored: targets.length, unscored, errors: result.errors.length }));
