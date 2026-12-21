/**
 * Read every legacy spelling rule's measures on a writer's sample against the
 * dictionary (#604 W5).
 *
 *   npm run report:writer-rules -- --aligned ALIGNED.jsonl --out NEW_REPORT.md \
 *     [--writer fitted-pair-trigram] [--words 16000] [--first-seed 7604000]
 *
 * `ALIGNED.jsonl` is the aligned corpus `npm run align:writer-roots` writes.
 * The dictionary side is counted from it at run time. The sample is spelled
 * through the public generator. The report is a guide for review packets, not
 * a gate: see docs/fitted-writer.md#rule-report.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createGenerator, englishConfig } from "../../src/index.js";
import { legacyEnglishConfig } from "../../src/config/english.js";
import type { LanguageConfig } from "../../src/config/language.js";
import { loadFittedPairBigramTable } from "../../src/core/writers/fitted-pair-bigram-data.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../../src/core/writers/fitted-pair-trigram.js";
import { git } from "../quality/git.js";
import { sha256 } from "../review/wordlikeness/model.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";
import { ENTRIES, type Entry } from "./writer-rule-inventory.js";
import {
  BAND, formatContextTable, groupsRebuildLetters, insideKsBySoundBefore, readMeasure, rootFinalKsBySoundBefore, rootFromAligned,
  rootFromWord, showReading, writerRuleMeasures, xContextRows, type Reading, type SpelledRoot,
} from "./writer-rules.js";

const { values } = parseArgs({
  options: {
    aligned: { type: "string" }, out: { type: "string" },
    writer: { type: "string", default: FITTED_PAIR_TRIGRAM_WRITER_ID },
    words: { type: "string", default: "16000" },
    "first-seed": { type: "string", default: "7604000" },
  },
});
if (!values.aligned || !values.out) {
  throw new Error("Use --aligned ALIGNED.jsonl --out NEW_REPORT.md [--writer ID] [--words N] [--first-seed SEED]");
}
const writerId = values.writer!;
const words = Number(values.words);
const firstSeed = Number(values["first-seed"]);
if (!Number.isInteger(words) || words < 1 || !Number.isInteger(firstSeed)) throw new Error("--words and --first-seed take integers.");
const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * `legacy` runs with the config it had as English's default, with its medial
 * onset doubler and gap spellings. Any other writer runs with the English
 * config, which has neither, since a fitted writer's tables hold both
 * (docs/fitted-writer.md#config).
 */
function writerConfig(writer: string): LanguageConfig {
  return writer === legacyEnglishConfig.writer ? legacyEnglishConfig : { ...englishConfig, writer };
}

const corpus = await readFile(values.aligned, "utf8");
const dictionary = corpus.trim().split("\n").map((line) => rootFromAligned(JSON.parse(line) as AlignedRoot));
const config = writerConfig(writerId);
const generator = createGenerator(config);
const sample: SpelledRoot[] = Array.from({ length: words }, (_, k) => {
  const seed = firstSeed + k;
  return rootFromWord(seed, generator.generateWord({ seed, trace: true }));
});

const measures = writerRuleMeasures(config);
const readings = new Map(measures.map((measure) => [measure.id, readMeasure(measure, dictionary, sample)]));
const readingOf = (id: string): Reading => {
  const reading = readings.get(id);
  if (!reading) throw new Error(`No measure ${id} in the registry.`);
  return reading;
};
const measured = ENTRIES.filter((entry) => entry.measures?.length);
const outOfBand = measures.map((measure) => readingOf(measure.id)).filter((reading) => !reading.inBand);

const digest = sha256(corpus);
const tableDigest = loadFittedPairBigramTable().source.alignedDigest;
const mismatched = sample.filter((root) => !groupsRebuildLetters(root)).length;
const { removedFactor, removedSlack, sharePoints } = BAND;
const preamble = [
  `- **Writer.** \`${writerId}\` at revision \`${git(repository, "rev-parse", "HEAD")}\`, ${config === legacyEnglishConfig
    ? "with `legacyEnglishConfig`: the medial onset doubler and the gap spellings"
    : "with the English config: no medial onset doubling and no gap spellings"}.`,
  `- **Sample.** ${words} words, seeds ${firstSeed} to ${firstSeed + words - 1}, from \`createGenerator(config).generateWord({ seed, trace: true })\`. ` +
    "Each root is read from its trace's base spelling: its sounds, and the letters each unit's cells hold." +
    (mismatched ? ` In ${mismatched} roots the letter groups do not spell the root's letters, so group-based measures are approximate there.` : ""),
  `- **Dictionary.** The ${dictionary.length} roots of the aligned corpus, SHA-256 \`${digest}\`, one vote each. ` +
    (digest === tableDigest ? "The fitted writer tables were fitted from the same corpus." : `The fitted writer tables record \`${tableDigest}\`.`),
  `- **Band.** One heuristic for every rule, shown as information. A pattern: at most ${removedFactor} times the dictionary's share of roots, ` +
    `times the sample's roots, plus ${removedSlack}. A share: within ${sharePoints} points of the dictionary's. A ceiling: at most ${sharePoints} points ` +
    "above it. Roots with an x: at most the dictionary's share. A share at the sample's contexts: within " +
    `${sharePoints} points of the dictionary's rate at each sample site's context (what comes before and where the site sits, else what comes ` +
    "before, else every site).",
  "- **Status.** Each rule's status for `fitted-pair-trigram`, as `evaluation/corpus/writer-rule-inventory.ts` records it. " +
    "The report is a guide for review packets, not a gate: a status changes by hand.",
];

function ruleRows(entry: Entry): string[] {
  return entry.measures!.map((id, i) => {
    const reading = readingOf(id);
    const { dictionary: dictionaryCell, writer } = showReading(reading);
    const rule = i === 0 ? `\`${entry.id}\`` : "";
    return `| ${rule} | ${i === 0 ? entry.status : ""} | \`${id}\` | ${dictionaryCell} | ${writer} | ${reading.band} | ${reading.inBand ? "in" : "**out**"} |`;
  });
}

function statusCheck(): string[] {
  const retiredOut = measured.filter((entry) => entry.status === "retired" && entry.measures!.some((id) => !readingOf(id).inBand));
  const openIn = measured.filter((entry) => entry.status === "open" && entry.measures!.every((id) => readingOf(id).inBand));
  const list = (entries: Entry[], text: (entry: Entry) => string) => (entries.length ? entries.map((entry) => `- \`${entry.id}\`${text(entry)}`) : ["- none"]);
  return [
    "Retired, with a measure out of band:", "",
    ...list(retiredOut, (entry) => `: ${entry.measures!.filter((id) => !readingOf(id).inBand).map((id) => `\`${id}\``).join(", ")}`), "",
    "Open, with every measure in band:", "", ...list(openIn, () => ""),
  ];
}

const unmeasured = ENTRIES.filter((entry) => !entry.measures?.length);
const named = new Set(measured.flatMap((entry) => entry.measures!));
const unnamed = measures.filter((measure) => !named.has(measure.id)).map((measure) => readingOf(measure.id));
function measureRow(reading: Reading): string {
  const { dictionary: dictionaryCell, writer } = showReading(reading);
  return `| \`${reading.measure.id}\` | ${dictionaryCell} | ${writer} | ${reading.band} | ${reading.inBand ? "in" : "**out**"} |`;
}
const countBy = (entries: readonly Entry[]) => Object.entries(entries.reduce<Record<string, number>>((counts, entry) =>
  ({ ...counts, [entry.status]: (counts[entry.status] ?? 0) + 1 }), {})).map(([status, count]) => `${status} ${count}`).join(", ");

const lines = [
  "# Writer rule report", "", ...preamble, "",
  `## Out of band (${outOfBand.length} of ${measures.length} measures)`, "",
  ...(outOfBand.length ? outOfBand.map((reading) => `- \`${reading.measure.id}\``) : ["- none"]), "",
  "## Rules", "",
  `${measured.length} entries name measures. ${unmeasured.length} have nothing to count (${countBy(unmeasured)}); their notes in the inventory say why.`, "",
  "| Rule | Status | Measure | Dictionary | Writer | Band | |", "| --- | --- | --- | ---: | ---: | --- | --- |",
  ...measured.flatMap(ruleRows), "",
  "### Measures no entry names", "",
  ...(unnamed.length
    ? ["| Measure | Dictionary | Writer | Band | |", "| --- | ---: | ---: | --- | --- |", ...unnamed.map(measureRow)]
    : ["None."]), "",
  "## Status check", "",
  "The statuses are for `fitted-pair-trigram`. For another writer this compares that writer's sample with them.", "",
  ...statusCheck(), "",
  "## x at /k s/ and /g z/", "",
  "By the two sounds, what comes before (a vowel, /n/ or /ŋ/, another consonant, the root's start) and where the site sits " +
    "(the root's end, or inside it before a vowel or a consonant). The sites columns give each context's share of all sites, " +
    "so a difference between the sample's sounds and the dictionary's shows.", "",
  ...formatContextTable("Context", xContextRows(dictionary, sample)), "",
  "### /k s/ at the root's end, by the sound before", "",
  "The sites of `ks:x-share-root-final`.", "",
  ...formatContextTable("Sound before", rootFinalKsBySoundBefore(dictionary, sample)), "",
  "### /k s/ inside a root, by the sound before", "",
  "The sites of `ks:x-share-medial`.", "",
  ...formatContextTable("Sound before", insideKsBySoundBefore(dictionary, sample)), "",
  "## Examples out of band", "",
  "Up to three sample roots per measure: for a pattern, roots that hold it; for a share, roots with a site on the side the writer leans to " +
    "(a hit when it is at or above the dictionary, a miss when below).", "",
  ...outOfBand.flatMap((reading) => [`- \`${reading.measure.id}\`: ${reading.examples.length ? reading.examples.join("; ") : "none in the sample"}`]),
];
await writeFile(values.out, `${lines.join("\n")}\n`, { flag: "wx" });
console.log(JSON.stringify({ out: values.out, writer: writerId, words, outOfBand: outOfBand.map((reading) => reading.measure.id) }));
