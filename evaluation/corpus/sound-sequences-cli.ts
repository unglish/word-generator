/**
 * Rank the sound sequences the generator makes far more often than the
 * dictionary's roots (#618).
 *
 *   npm run report:sound-sequences -- --aligned ALIGNED.jsonl --out NEW_REPORT.md \
 *     [--words 20000] [--first-seed 2604000] [--min-count 10] [--top 100]
 *
 * `ALIGNED.jsonl` is the aligned corpus `npm run align:writer-roots` writes.
 * The dictionary side is counted from it at run time. The sample is the
 * lexical roots of words from the public generator. The report is a guide for
 * review packets, not a gate: see docs/sound-sequences.md.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { generateWord } from "../../src/index.js";
import { loadFittedPairBigramTable } from "../../src/core/writers/fitted-pair-bigram-data.js";
import { git } from "../quality/git.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";
import {
  EDGE, ONSET_SUPPORT, PSEUDOCOUNT, STRESS_MARK, VOWEL_ONLY_GENERATED_MARK, formatRanking, onsetInventory, rankSequences, resyllabify, rootFromAligned,
  rootFromWord, sameSyllables,
} from "./sound-sequences.js";

const { values } = parseArgs({
  options: {
    aligned: { type: "string" }, out: { type: "string" },
    words: { type: "string", default: "20000" },
    "first-seed": { type: "string", default: "2604000" },
    "min-count": { type: "string", default: "10" },
    top: { type: "string", default: "100" },
  },
});
if (!values.aligned || !values.out) {
  throw new Error("Use --aligned ALIGNED.jsonl --out NEW_REPORT.md [--words N] [--first-seed SEED] [--min-count K] [--top N]");
}
const [words, firstSeed, minCount, top] = [values.words, values["first-seed"], values["min-count"], values.top].map(Number);
if (![words, firstSeed, minCount, top].every(Number.isInteger) || words < 1 || minCount < 1 || top < 1) {
  throw new Error("--words, --first-seed, --min-count and --top take integers; all but --first-seed at least 1.");
}
const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const corpus = await readFile(values.aligned, "utf8");
const dictionaryAsAligned = corpus.trim().split("\n").map((line) => rootFromAligned(JSON.parse(line) as AlignedRoot));
const generatedAsGenerated = Array.from({ length: words }, (_, k) => {
  const seed = firstSeed + k;
  return rootFromWord(seed, generateWord({ seed }));
});
const onsets = onsetInventory(dictionaryAsAligned);
const dictionary = dictionaryAsAligned.map((root) => resyllabify(root, onsets));
const generated = generatedAsGenerated.map((root) => resyllabify(root, onsets));
const ranking = rankSequences(dictionary, generated, minCount);

const vowelsOnlyGenerated = ranking.vowelsOnlyGenerated.size
  ? `${[...ranking.vowelsOnlyGenerated].map(([vowel, roots]) => `\`${vowel}\` (${roots} sample roots)`).join(", ")}. ` +
    `No dictionary root has these, so a sequence with one ranks on that alone; the table marks it ${VOWEL_ONLY_GENERATED_MARK}. ` +
    "Check whether the two sides write one sound two ways before reading those rows."
  : "None: every vowel the sample has, with its stress, is in some dictionary root.";
const unchanged = (before: typeof dictionary, after: typeof dictionary) => after.filter((root, i) => sameSyllables(root, before[i])).length;
const digest = createHash("sha256").update(corpus).digest("hex");
const tableDigest = loadFittedPairBigramTable().source.alignedDigest;
const lines = [
  "# Sound sequence report", "",
  `- **Generator.** \`generateWord({ seed })\` at revision \`${git(repository, "rev-parse", "HEAD")}\`, English's default config.`,
  `- **Sample.** The lexical roots of ${words} words, seeds ${firstSeed} to ${firstSeed + words - 1}.`,
  `- **Dictionary.** The ${dictionary.length} roots of the aligned corpus, SHA-256 \`${digest}\`, one vote each. ` +
    (digest === tableDigest ? "The fitted writer tables were fitted from the same corpus." : `The fitted writer tables record \`${tableDigest}\`.`),
  "- **Syllables.** Both sides are split again by one parser: a consonant run between two vowels gives the next syllable its longest tail " +
    `that starts at least ${ONSET_SUPPORT} dictionary roots. It keeps the corpus's split in ${unchanged(dictionaryAsAligned, dictionary)} ` +
    `of ${dictionary.length} dictionary roots and the generator's in ${unchanged(generatedAsGenerated, generated)} of ${words} sample roots.`,
  `- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge \`${EDGE}\`. Only sequences that touch ` +
    `the edge or cross a syllable or slot boundary count. \`${STRESS_MARK}\` marks a vowel with primary or secondary stress; ` +
    "a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.",
  "- **Length match.** Each dictionary root is weighted so that syllable counts have the sample's shares. Sample and dictionary roots, and the weight, by syllable count: " +
    `${ranking.lengths.map(({ syllables, generated: g, dictionary: d, weight }) => `${syllables}: ${g}, ${d}, ×${weight.toFixed(2)}`).join("; ")}.`,
  `- **Ranking.** Sequences in at least ${minCount} sample roots, by ratio: the sample's share of roots over the dictionary's length-matched share, ` +
    `each count plus ${PSEUDOCOUNT}, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.`,
  `- **Vowels the dictionary lacks.** ${vowelsOnlyGenerated}`,
  "- **Use.** A guide for review packets, not a gate.",
  "",
  `## Top ${Math.min(top, ranking.rows.length)} of ${ranking.rows.length} sequences`, "",
  ...formatRanking(ranking, top),
];
await writeFile(values.out, `${lines.join("\n")}\n`, { flag: "wx" });
console.log(JSON.stringify({ out: values.out, words, ranked: ranking.rows.length, top: ranking.rows.slice(0, 5).map((row) => row.sequence) }));
