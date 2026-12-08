/**
 * Score the writer on real dictionary roots (#604 W2).
 *
 *   npm run score:writer-real-words -- \
 *     --source PINNED_CMU --phase-one PINNED_PHASE_ONE.json --out NEW_REPORT.md [--replicates 5] [--writer legacy]
 */
import { writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { englishConfig } from "../../src/config/english.js";
import type { Phoneme, Syllable } from "../../src/types.js";
import { DEFAULT_WRITER_ID } from "../../src/core/writers/registry.js";
import { createSeededRng } from "../../src/utils/random.js";
import { git } from "../quality/git.js";
import { readSpellings } from "../quality/uci/reference.js";
import { E2_FITTING_ASSUMPTION } from "./fit-assumption.js";
import { createRootSpeller } from "./real-word-writer.js";
import {
  formatReport, hasReducedVowel, REAL_WORD_SCORE_VERSION, REDUCED_VOWEL, rootSyllables, scoreRealWords,
  trigramReference, type ScoringTarget,
} from "./real-word-score.js";
import { loadAuditedPopulation, verifyMappedRootPairs, X5_POPULATION } from "./syllabified-population.js";
import { CMU_ROOT_SYLLABIFICATION_V1, inferSyllables, onsetInventories } from "./syllabified-reference.js";
import { loadPinnedRootPairCensus } from "./uci-root-counts.js";
import { cmuLegacyEnglishAdapter, mapReferenceTokens } from "./variety-adapter.js";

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

const population = await loadAuditedPopulation({
  source: values.source, phaseOne: values["phase-one"],
  audit: join(root, "evaluation/corpus/root-coda-exclusions.json"), projection: join(root, "data/cmu/phoneme-normalization.json"),
});
const roots = population.roots.map(({ source, surfaces }) => ({ source, surfaces, phones: mapReferenceTokens(source.tokens, cmuLegacyEnglishAdapter) }));
verifyMappedRootPairs(roots, await loadPinnedRootPairCensus());
// Only audited-min3 is read below, so the #304 onsets and the config-legal license are left empty.
const inventories = onsetInventories([], roots.map(row => row.phones), () => false);
const reference = trigramReference(await readSpellings());

const phonemes = new Map<string, Phoneme>();
for (const phoneme of englishConfig.phonemes) if (!phonemes.has(phoneme.sound)) phonemes.set(phoneme.sound, phoneme);

interface RootTarget extends ScoringTarget { syllables: Syllable[] }
const targets: RootTarget[] = [];
const unscored: Record<string, number> = {};
const pronunciations = new Map<string, number>();
for (const { source, phones } of roots) {
  if (!reference.spellings.has(source.spelling)) throw new Error(`Audited root ${source.spelling} is not an ordinary spelling.`);
  const analysis = inferSyllables(phones, CMU_ROOT_SYLLABIFICATION_V1.policy, inventories);
  const input = analysis.status === "inferred" ? rootSyllables(phones, analysis, sound => phonemes.get(sound)) : null;
  if (input?.status !== "mapped") {
    const reason = analysis.status === "unavailable" ? analysis.reason : "unmapped-sound";
    unscored[reason] = (unscored[reason] ?? 0) + 1;
    continue;
  }
  const { syllables } = input;
  targets.push({ spelling: source.spelling, syllableCount: syllables.length, reducedVowel: hasReducedVowel(syllables), syllables });
  const key = syllables.map(s => `${s.stress ?? ""}${[...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound).join(" ")}`).join(".");
  pronunciations.set(key, (pronunciations.get(key) ?? 0) + 1);
}

// The config names the writer; `--writer` scores another registered one on the same English data.
const config = values.writer ? { ...englishConfig, writer: values.writer } : englishConfig;
const writerId = config.writer ?? DEFAULT_WRITER_ID;
const spell = createRootSpeller(config);
const result = scoreRealWords(targets, reference, (target, seed) => spell(target.syllables, createSeededRng(seed)), replicates);
const sharedPronunciation = [...pronunciations.values()].filter(count => count > 1).reduce((sum, count) => sum + count, 0);
const { ah, er } = E2_FITTING_ASSUMPTION;
const preamble = [
  `- **Version.** \`${REAL_WORD_SCORE_VERSION}\` at revision \`${git(root, "rev-parse", "HEAD")}\`.`,
  `- **Writer.** \`${writerId}\`, built from \`englishConfig\` through the writer seam by \`createRootSpeller\` in \`evaluation/corpus/real-word-writer.ts\`. Each root is spelled as a bare lexical root, without root selection, medial onset doubling, gap spellings, affixes or the root rime check.`,
  `- **Inputs.** CMUdict SHA-256 \`${X5_POPULATION.cmu}\`, Phase 1 root ledger digest \`${X5_POPULATION.phaseOne}\`, root coda audit \`${X5_POPULATION.codaAudit}\`, and the ${reference.spellings.size} spellings in \`data/cmu/ordinary/spellings.txt\`.`,
  `- **Population.** ${roots.length} audited roots, one vote each, with their first CMU pronunciation. ${targets.length} are scored. Unscored: ${Object.keys(unscored).length ? Object.entries(unscored).sort().map(([reason, count]) => `${reason} ${count}`).join(", ") : "none"}.`,
  `- **Syllables.** \`${CMU_ROOT_SYLLABIFICATION_V1.policy}\` (\`${CMU_ROOT_SYLLABIFICATION_V1.version}\`), the syllabifier in \`evaluation/corpus/syllabified-reference.ts\`.`,
  `- **Sounds.** The \`${cmuLegacyEnglishAdapter.descriptor.version}\` adapter with the E2 fitting identity: ${Object.entries({ ...ah.mapping, ...er.mapping }).map(([token, sound]) => `${token} → /${sound}/`).join(", ")}, OW → /əʊ/. CMU stress 1 and 2 become \`ˈ\` and \`ˌ\`; stress 0 leaves the syllable unmarked. A one-syllable root takes \`ˈ\`, as every generated monosyllable does.`,
  `- **Reduced vowels.** An AH0 reaches the writer as an unstressed /${REDUCED_VOWEL}/. Other unstressed vowels keep their full identity with no stress mark, and are not counted as reduced. A root is "with a reduced vowel" when any nucleus is /${REDUCED_VOWEL}/. WX3 in #604 decides what the writer should see instead.`,
  `- **Shared pronunciations.** ${sharedPronunciation} scored roots share their mapped sounds and stress with another root.`,
  `- **Replicates.** ${replicates}.`,
];
await writeFile(values.out, formatReport(result, preamble), { flag: "wx" });
console.log(JSON.stringify({ out: values.out, scored: targets.length, unscored, errors: result.errors.length }));
