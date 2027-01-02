/**
 * Rank the sound sequences the generator makes far more often than the
 * dictionary's roots (#618).
 *
 *   npm run report:sound-sequences -- --out NEW_REPORT.md [--words 20000] [--first-seed 2604000] [--min-count 10] [--top 100]
 *
 * One parser splits both sides into syllables, so a sequence's boundaries
 * depend on its sounds and not on which side split it. A sequence is two or
 * three symbols in a row, where a symbol is a sound or the root's edge. Only
 * sequences that cross a syllable or slot boundary, or touch the root's edge,
 * are counted; a cluster inside one onset or one coda is the cluster tables'
 * business. The report is a guide for review packets, not a gate: see
 * docs/sound-sequences.md.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { generateWord } from "../../src/index.js";
import type { Word } from "../../src/types.js";
import { git } from "../quality/git.js";
import { codaSize, onsetInventory, readAmericanRoots, type CorpusRoot } from "./roots.js";
import { compare, ensure, sum } from "./tallies.js";

export interface SoundSyllable {
  onset: readonly string[];
  nucleus: readonly string[];
  coda: readonly string[];
  /** Primary or secondary stress. */
  stressed: boolean;
}
/** A root's syllables. `label` names it in examples. */
export interface SoundRoot {
  label: string;
  syllables: readonly SoundSyllable[];
}

export const rootFromCorpus = ({ spelling, syllables }: CorpusRoot): SoundRoot => ({
  label: spelling,
  syllables: syllables.map(({ onset, nucleus, coda, stress }) => ({
    onset: onset.map(({ sound }) => sound), nucleus: [nucleus.sound], coda: coda.map(({ sound }) => sound), stressed: stress > 0,
  })),
});

function rootFromWord(seed: number, word: Word): SoundRoot {
  if (!word.lexical) throw new Error(`Seed ${seed}: the word has no lexical root.`);
  return {
    label: `${seed} ${word.written.clean} /${word.pronunciation}/`,
    syllables: word.lexical.root.map(({ onset, nucleus, coda, stress }) => ({
      onset: onset.map(({ sound }) => sound), nucleus: nucleus.map(({ sound }) => sound), coda: coda.map(({ sound }) => sound),
      stressed: stress !== undefined,
    })),
  };
}

/** Split the consonants between each two vowels again. Nuclei, stress and the root's outer consonants stay where they are. */
export function resyllabify({ label, syllables }: SoundRoot, onsets: ReadonlySet<string>): SoundRoot {
  const split = syllables.map(syllable => ({ ...syllable }));
  for (const [i, next] of split.entries()) {
    const before = split[i - 1];
    if (!before) continue;
    const run = [...before.coda, ...next.onset];
    const size = codaSize(run, onsets);
    before.coda = run.slice(0, size);
    next.onset = run.slice(size);
  }
  return { label, syllables: split };
}

/** The root's edge, before its first sound and after its last. */
const EDGE = "#";
/** Marks a stressed vowel in a sequence. */
const STRESS_MARK = "ˈ";

interface RootSymbol {
  key: string;
  /** The syllable slot it is in, or an edge, which is a slot of its own. */
  slot: string;
}

function symbolsOf({ syllables }: SoundRoot): RootSymbol[] {
  const sounds = syllables.flatMap(({ onset, nucleus, coda, stressed }, index) => [
    ...onset.map(key => ({ key, slot: `${index} onset` })),
    ...nucleus.map(sound => ({ key: stressed ? STRESS_MARK + sound : sound, slot: `${index} nucleus` })),
    ...coda.map(key => ({ key, slot: `${index} coda` })),
  ]);
  return [{ key: EDGE, slot: "start" }, ...sounds, { key: EDGE, slot: "end" }];
}

/** The distinct runs of two or three symbols in a root that cross a boundary, joined by spaces. */
export function sequencesOf(root: SoundRoot): Set<string> {
  const symbols = symbolsOf(root);
  return new Set([2, 3].flatMap(length => symbols.slice(length - 1).flatMap((_, start) => {
    const window = symbols.slice(start, start + length);
    return window.some(({ slot }) => slot !== window[0].slot) ? [window.map(({ key }) => key).join(" ")] : [];
  })));
}

const vowelsOf = (root: SoundRoot): Set<string> =>
  new Set(symbolsOf(root).filter(({ slot }) => slot.endsWith("nucleus")).map(({ key }) => key));

/** The roots that hold each key. */
function holders(roots: readonly SoundRoot[], keysOf: (root: SoundRoot) => Set<string>): Map<string, SoundRoot[]> {
  const byKey = new Map<string, SoundRoot[]>();
  for (const root of roots) for (const key of keysOf(root)) ensure(byKey, key, () => []).push(root);
  return byKey;
}

const ofLength = (roots: readonly SoundRoot[], syllables: number): number =>
  roots.filter(root => root.syllables.length === syllables).length;

/**
 * Weigh the dictionary's roots so that its syllable counts have the sample's
 * shares: generated share over dictionary share. A count that only one side
 * has gets weight 0, since there is nothing to match it with.
 */
export function matchSyllableCounts(dictionary: readonly SoundRoot[], generated: readonly SoundRoot[]) {
  const lengths = new Set([...dictionary, ...generated].map(({ syllables }) => syllables.length));
  return [...lengths].sort((a, b) => a - b).map(syllables => {
    const counts = { generated: ofLength(generated, syllables), dictionary: ofLength(dictionary, syllables) };
    const weight = counts.dictionary ? (counts.generated / generated.length) / (counts.dictionary / dictionary.length) : 0;
    return { syllables, ...counts, weight };
  });
}

/** Added to both counts before the ratio, so a sequence the dictionary lacks ranks by its own count. */
export const PSEUDOCOUNT = 0.5;

/**
 * Every sequence the generated roots hold in at least `minCount` roots, by
 * ratio, then generated count, then the sequence. The dictionary's rate is
 * taken at the sample's syllable counts (`matchSyllableCounts`): English makes
 * shorter roots than the dictionary on purpose, and sequences typical of short
 * roots would otherwise rank for that alone. Both sides must be split by the
 * same onsets.
 */
export function rankSequences(dictionary: readonly SoundRoot[], generated: readonly SoundRoot[], minCount: number) {
  const inDictionary = holders(dictionary, sequencesOf);
  const lengths = matchSyllableCounts(dictionary, generated);
  // Sum in one fixed order, so sides with equal counts get equal totals.
  const weigh = (roots: readonly SoundRoot[]) => sum(lengths.map(({ syllables, weight }) => weight * ofLength(roots, syllables)));
  const matchedDictionaryRoots = weigh(dictionary);
  const rows = [...holders(generated, sequencesOf)].filter(([, roots]) => roots.length >= minCount).map(([sequence, roots]) => {
    const own = inDictionary.get(sequence) ?? [];
    const matchedRoots = weigh(own);
    const ratio = ((roots.length + PSEUDOCOUNT) / generated.length) / ((matchedRoots + PSEUDOCOUNT) / matchedDictionaryRoots);
    return { sequence, generated: roots, dictionary: own, matchedRoots, ratio };
  });
  type Row = typeof rows[number];
  // Compare ratios by cross products of the smoothed counts, so rows with equal counts tie.
  const cross = (a: Row, b: Row) => (a.generated.length + PSEUDOCOUNT) * (b.matchedRoots + PSEUDOCOUNT);
  rows.sort((a, b) => cross(b, a) - cross(a, b) || b.generated.length - a.generated.length || compare(a.sequence, b.sequence));
  const dictionaryVowels = holders(dictionary, vowelsOf);
  /** Vowels, stress-marked as in a sequence, that no dictionary root has, and how many generated roots have them. */
  const vowelsOnlyGenerated = new Map([...holders(generated, vowelsOf)].filter(([vowel]) => !dictionaryVowels.has(vowel))
    .map(([vowel, roots]) => [vowel, roots.length] as const).sort(([a, x], [b, y]) => y - x || compare(a, b)));
  return { generatedRoots: generated.length, matchedDictionaryRoots, lengths, rows, vowelsOnlyGenerated };
}
type Ranking = ReturnType<typeof rankSequences>;

const percent = (count: number, of: number) => `${((100 * count) / of).toFixed(2)}%`;
const examples = (roots: readonly SoundRoot[]) => roots.slice(0, 3).map(({ label }) => label.replaceAll("|", "\\|")).join("; ");
/** Follows a sequence that holds a vowel no dictionary root has. */
const VOWEL_ONLY_GENERATED_MARK = "°";

/** The ranking table, one row per sequence, the first `top` rows. */
export function formatRanking({ rows, generatedRoots, matchedDictionaryRoots, vowelsOnlyGenerated }: Ranking, top: number): string[] {
  const mark = (sequence: string) => sequence.split(" ").some(key => vowelsOnlyGenerated.has(key)) ? ` ${VOWEL_ONLY_GENERATED_MARK}` : "";
  return [
    "| Rank | Sequence | Generated roots | Dictionary roots (length-matched share) | Ratio | Generated examples | Dictionary examples |",
    "| ---: | --- | ---: | ---: | ---: | --- | --- |",
    ...rows.slice(0, top).map(({ sequence, generated, dictionary, matchedRoots, ratio }, index) =>
      `| ${index + 1} | \`${sequence}\`${mark(sequence)} | ${generated.length} (${percent(generated.length, generatedRoots)}) | ` +
      `${dictionary.length} (${percent(matchedRoots, matchedDictionaryRoots)}) | ${ratio.toFixed(1)} | ` +
      `${examples(generated)} | ${examples(dictionary)} |`),
  ];
}

function readCount(name: string, text: string): number {
  const count = Number(text);
  if (!Number.isInteger(count) || count < 1) throw new Error(`--${name} takes an integer of at least 1.`);
  return count;
}

async function main() {
  const { values } = parseArgs({ options: {
    out: { type: "string" }, words: { type: "string", default: "20000" }, "first-seed": { type: "string", default: "2604000" },
    "min-count": { type: "string", default: "10" }, top: { type: "string", default: "100" },
  } });
  if (!values.out) throw new Error("Use --out NEW_REPORT.md [--words N] [--first-seed SEED] [--min-count K] [--top N]");
  const words = readCount("words", values.words), firstSeed = readCount("first-seed", values["first-seed"]);
  const minCount = readCount("min-count", values["min-count"]), top = readCount("top", values.top);

  const { roots, digest } = readAmericanRoots();
  const dictionary = roots.map(rootFromCorpus);
  const onsets = onsetInventory(dictionary.map(({ syllables }) => syllables[0].onset.join(" ")));
  const generated = Array.from({ length: words }, (_, k) =>
    resyllabify(rootFromWord(firstSeed + k, generateWord({ seed: firstSeed + k })), onsets));
  const ranking = rankSequences(dictionary, generated, minCount);

  const vowels = [...ranking.vowelsOnlyGenerated].map(([vowel, count]) => `\`${vowel}\` (${count} sample roots)`).join(", ");
  const revision = git(fileURLToPath(new URL("../../", import.meta.url)), "rev-parse", "HEAD");
  await writeFile(values.out, [
    "# Sound sequence report", "",
    `- **Generator.** \`generateWord({ seed })\` at revision \`${revision}\`, English's default config.`,
    `- **Sample.** The lexical roots of ${words} words, seeds ${firstSeed} to ${firstSeed + words - 1}.`,
    `- **Dictionary.** The ${dictionary.length} audited roots, SHA-256 \`${digest}\`, one vote each.`,
    "- **Syllables.** Both sides are split by one parser: a consonant run between two vowels gives the next syllable its longest tail " +
      "that starts at least 3 dictionary roots.",
    `- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge \`${EDGE}\`. Only sequences that touch ` +
      `the edge or cross a syllable or slot boundary count. \`${STRESS_MARK}\` marks a vowel with primary or secondary stress; ` +
      "a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.",
    "- **Length match.** Each dictionary root is weighted so that syllable counts have the sample's shares. Sample and dictionary roots, and the weight, by syllable count: " +
      `${ranking.lengths.map(({ syllables, generated: g, dictionary: d, weight }) => `${syllables}: ${g}, ${d}, ×${weight.toFixed(2)}`).join("; ")}.`,
    `- **Ranking.** Sequences in at least ${minCount} sample roots, by ratio: the sample's share of roots over the dictionary's length-matched share, ` +
      `each count plus ${PSEUDOCOUNT}, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.`,
    `- **Vowels the dictionary lacks.** ${vowels ? `${vowels}. No dictionary root has these, so a sequence with one ranks on that alone; ` +
      `the table marks it ${VOWEL_ONLY_GENERATED_MARK}. Check whether the two sides write one sound two ways before reading those rows.` : "None."}`,
    "- **Use.** A guide for review packets, not a gate.", "",
    `## Top ${Math.min(top, ranking.rows.length)} of ${ranking.rows.length} sequences`, "",
    ...formatRanking(ranking, top), "",
  ].join("\n"), { flag: "wx" });
  const top5 = ranking.rows.slice(0, 5).map(({ sequence }) => sequence);
  console.log(JSON.stringify({ out: values.out, words, ranked: ranking.rows.length, top: top5 }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
