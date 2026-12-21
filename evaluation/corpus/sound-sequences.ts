/**
 * Rank the sound sequences a sample of generated roots makes far more often
 * than the dictionary's roots (#618).
 *
 * Both sides are read as roots of syllables of phoneme ids, then split again
 * by one parser, so a sequence's boundaries depend on its sounds and not on
 * which side split it. A sequence is two or three symbols in a row, where a
 * symbol is a sound or the root's edge. Only sequences that cross a syllable
 * or slot boundary, or touch the root's edge, are counted; a cluster inside
 * one onset or one coda is the cluster tables' business. Nothing here names an
 * English sound: every rate is counted from the two sides at run time.
 *
 * The report is a guide for review packets, not a gate.
 */
import type { Word } from "../../src/types.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";

// ---------------------------------------------------------------------------
// Roots
// ---------------------------------------------------------------------------

/** One syllable as phoneme ids. `stressed` is primary or secondary stress. */
export interface SoundSyllable {
  onset: readonly string[];
  nucleus: readonly string[];
  coda: readonly string[];
  stressed: boolean;
}
/** A root's syllables. `label` names it in examples. */
export interface SoundRoot { label: string; syllables: readonly SoundSyllable[] }

const SLOTS = ["onset", "nucleus", "coda"] as const;
type Slot = typeof SLOTS[number];

/** A dictionary root from one record of the aligned corpus, with the corpus's own syllables. */
export function rootFromAligned(record: AlignedRoot): SoundRoot {
  const syllables: { onset: string[]; nucleus: string[]; coda: string[]; stressed: boolean }[] = [];
  for (const sound of record.pairs.flatMap((pair) => pair.sounds)) {
    syllables[sound.syllable] ??= { onset: [], nucleus: [], coda: [], stressed: sound.stress !== "unstressed" };
    syllables[sound.syllable][sound.slot].push(sound.sound);
  }
  return { label: record.spelling, syllables };
}

/** A generated root from the public word's lexical root. */
export function rootFromWord(seed: number, word: Word): SoundRoot {
  if (!word.lexical) throw new Error(`Seed ${seed}: the word has no lexical root.`);
  const syllables = word.lexical.root.map((syllable): SoundSyllable => ({
    onset: syllable.onset.map((phoneme) => phoneme.sound),
    nucleus: syllable.nucleus.map((phoneme) => phoneme.sound),
    coda: syllable.coda.map((phoneme) => phoneme.sound),
    stressed: syllable.stress !== undefined,
  }));
  return { label: `${seed} ${word.written.clean} /${word.pronunciation}/`, syllables };
}

// ---------------------------------------------------------------------------
// One parser for both sides
// ---------------------------------------------------------------------------

/** The dictionary roots an onset must start before the parser opens a medial syllable with it (`audited-min3`). */
export const ONSET_SUPPORT = 3;

const joinSounds = (sounds: readonly string[]) => sounds.join(" ");

/** The onsets that start at least `minimum` roots, and the empty onset. */
export function onsetInventory(roots: readonly SoundRoot[], minimum = ONSET_SUPPORT): ReadonlySet<string> {
  const counts = new Map<string, number>();
  for (const root of roots) {
    const onset = joinSounds(root.syllables[0]?.onset ?? []);
    counts.set(onset, (counts.get(onset) ?? 0) + 1);
  }
  return new Set(["", ...[...counts].filter(([, count]) => count >= minimum).map(([onset]) => onset)]);
}

/**
 * Split each consonant run between two nuclei again: the longest tail of the
 * run that is in `onsets` starts the next syllable, the rest closes the one
 * before. Nuclei, stress and the root's outer consonants stay where they are.
 */
export function resyllabify(root: SoundRoot, onsets: ReadonlySet<string>): SoundRoot {
  const syllables = root.syllables.map((syllable) => ({ ...syllable }));
  for (let i = 0; i + 1 < syllables.length; i++) {
    const run = [...syllables[i].coda, ...syllables[i + 1].onset];
    const sizes = Array.from({ length: run.length + 1 }, (_, size) => size);
    const codaSize = sizes.find((size) => onsets.has(joinSounds(run.slice(size)))) ?? run.length;
    syllables[i].coda = run.slice(0, codaSize);
    syllables[i + 1].onset = run.slice(codaSize);
  }
  return { label: root.label, syllables };
}

const splitOf = (root: SoundRoot) => root.syllables.map((syllable) => SLOTS.map((slot) => joinSounds(syllable[slot])).join("|")).join(".");
/** Whether two roots have the same sounds in the same syllables and slots. */
export const sameSyllables = (a: SoundRoot, b: SoundRoot) => splitOf(a) === splitOf(b);

// ---------------------------------------------------------------------------
// Sequences
// ---------------------------------------------------------------------------

/** The root's edge, before its first sound and after its last. */
export const EDGE = "#";
/** Marks a stressed nucleus sound in a sequence key. */
export const STRESS_MARK = "ˈ";
export const SEQUENCE_LENGTHS = [2, 3] as const;

interface SoundSymbol { kind: "sound"; key: string; syllable: number; slot: Slot }
type RootSymbol = { kind: "edge" } | SoundSymbol;

function symbolsOf(root: SoundRoot): RootSymbol[] {
  const sounds = root.syllables.flatMap((syllable, index) => SLOTS.flatMap((slot) => syllable[slot].map((sound): SoundSymbol => ({
    kind: "sound", key: slot === "nucleus" && syllable.stressed ? `${STRESS_MARK}${sound}` : sound, syllable: index, slot,
  }))));
  return [{ kind: "edge" }, ...sounds, { kind: "edge" }];
}

const symbolKey = (symbol: RootSymbol) => (symbol.kind === "edge" ? EDGE : symbol.key);
const isSound = (symbol: RootSymbol): symbol is SoundSymbol => symbol.kind === "sound";

/** Whether a window touches the root's edge or spans more than one slot of one syllable. */
function crossesBoundary(window: readonly RootSymbol[]): boolean {
  const sounds = window.filter(isSound);
  if (sounds.length < window.length) return true;
  const [first] = sounds;
  return sounds.some((symbol) => symbol.syllable !== first.syllable || symbol.slot !== first.slot);
}

/**
 * The distinct sequences in a root: each run of two or three symbols that
 * crosses a boundary, as its keys joined by spaces. A stressed nucleus sound
 * carries `STRESS_MARK`.
 */
export function sequencesOf(root: SoundRoot): Set<string> {
  const symbols = symbolsOf(root);
  const found = new Set<string>();
  for (const length of SEQUENCE_LENGTHS) {
    for (let start = 0; start + length <= symbols.length; start++) {
      const window = symbols.slice(start, start + length);
      if (crossesBoundary(window)) found.add(window.map(symbolKey).join(" "));
    }
  }
  return found;
}

// ---------------------------------------------------------------------------
// Ranking
// ---------------------------------------------------------------------------

/** Added to both counts before the ratio, so a sequence the dictionary lacks ranks by its own count. */
export const PSEUDOCOUNT = 0.5;
export const EXAMPLES = 3;

/** Roots that hold a sequence on one side, also by syllable count, and the first few of them. */
interface Side { roots: number; bySyllables: Map<number, number>; examples: string[] }
export interface SequenceRow {
  sequence: string;
  generated: Side;
  dictionary: Side;
  /** The dictionary's roots with the sequence, each root carrying its syllable count's weight. */
  matchedRoots: number;
  /** Generated rate over length-matched dictionary rate, each count plus `PSEUDOCOUNT`. */
  ratio: number;
}
export interface Ranking {
  generatedRoots: number;
  dictionaryRoots: number;
  /** The weights' total over the dictionary: `dictionaryRoots` when it has every syllable count the sample has. */
  matchedDictionaryRoots: number;
  lengths: SyllableCountShare[];
  rows: SequenceRow[];
  /** Vowels, stress-marked as in a sequence, that generated roots hold and no dictionary root does, with their generated roots. */
  vowelsOnlyGenerated: ReadonlyMap<string, number>;
}

/** One syllable count's roots on each side, and the weight its dictionary roots carry. */
export interface SyllableCountShare { syllables: number; generated: number; dictionary: number; weight: number }

const countLengths = (roots: readonly SoundRoot[]) => {
  const counts = new Map<number, number>();
  for (const { syllables } of roots) counts.set(syllables.length, (counts.get(syllables.length) ?? 0) + 1);
  return counts;
};

/**
 * Weigh the dictionary's roots so that its syllable counts have the sample's
 * shares: generated share over dictionary share. A count that only one side
 * has gets weight 0, since there is nothing to match it with.
 */
export function matchSyllableCounts(dictionary: readonly SoundRoot[], generated: readonly SoundRoot[]): SyllableCountShare[] {
  const own = countLengths(dictionary);
  const sample = countLengths(generated);
  return [...new Set([...own.keys(), ...sample.keys()])].sort((a, b) => a - b).map((syllables) => {
    const [d, g] = [own.get(syllables) ?? 0, sample.get(syllables) ?? 0];
    return { syllables, generated: g, dictionary: d, weight: d ? (g / generated.length) / (d / dictionary.length) : 0 };
  });
}

/** The stress-marked vowels of a root. */
const vowelsOf = (root: SoundRoot) => new Set(symbolsOf(root).filter(isSound).filter((symbol) => symbol.slot === "nucleus").map(symbolKey));

function tally(roots: readonly SoundRoot[], keysOf: (root: SoundRoot) => Set<string> = sequencesOf): Map<string, Side> {
  const bySequence = new Map<string, Side>();
  for (const root of roots) {
    for (const sequence of keysOf(root)) {
      const side = bySequence.get(sequence) ?? { roots: 0, bySyllables: new Map<number, number>(), examples: [] };
      const syllables = root.syllables.length;
      side.roots++;
      side.bySyllables.set(syllables, (side.bySyllables.get(syllables) ?? 0) + 1);
      if (side.examples.length < EXAMPLES) side.examples.push(root.label);
      bySequence.set(sequence, side);
    }
  }
  return bySequence;
}

const byCodeUnits = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Larger ratio first, compared by cross products of the smoothed counts, so rows with equal counts tie. */
const byRatio = (a: SequenceRow, b: SequenceRow) =>
  (b.generated.roots + PSEUDOCOUNT) * (a.matchedRoots + PSEUDOCOUNT) - (a.generated.roots + PSEUDOCOUNT) * (b.matchedRoots + PSEUDOCOUNT);

/**
 * Every sequence the generated roots hold in at least `minCount` roots, by
 * ratio, then generated count, then the sequence. The dictionary's rate is
 * taken at the sample's syllable counts (`matchSyllableCounts`): English makes
 * shorter roots than the dictionary on purpose, and sequences typical of short
 * roots would otherwise rank for that alone. Roots are read as given:
 * split them with `resyllabify` first.
 */
export function rankSequences(dictionary: readonly SoundRoot[], generated: readonly SoundRoot[], minCount: number): Ranking {
  const dictionaryTally = tally(dictionary);
  const lengths = matchSyllableCounts(dictionary, generated);
  // Sum in one fixed order, so sides with equal counts get equal totals.
  const weigh = (countOf: (syllables: number) => number) =>
    lengths.reduce((total, { syllables, weight }) => total + weight * countOf(syllables), 0);
  const matchedDictionaryRoots = lengths.reduce((total, { weight, dictionary: roots }) => total + weight * roots, 0);
  const none: Side = { roots: 0, bySyllables: new Map(), examples: [] };
  const rows = [...tally(generated)]
    .filter(([, side]) => side.roots >= minCount)
    .map(([sequence, side]): SequenceRow => {
      const other = dictionaryTally.get(sequence) ?? none;
      const matchedRoots = weigh((syllables) => other.bySyllables.get(syllables) ?? 0);
      const ratio = ((side.roots + PSEUDOCOUNT) / generated.length) / ((matchedRoots + PSEUDOCOUNT) / matchedDictionaryRoots);
      return { sequence, generated: side, dictionary: other, matchedRoots, ratio };
    })
    .sort((a, b) => byRatio(a, b) || b.generated.roots - a.generated.roots || byCodeUnits(a.sequence, b.sequence));
  const dictionaryVowels = tally(dictionary, vowelsOf);
  const vowelsOnlyGenerated = new Map([...tally(generated, vowelsOf)]
    .filter(([vowel]) => !dictionaryVowels.has(vowel))
    .sort(([a, x], [b, y]) => y.roots - x.roots || byCodeUnits(a, b))
    .map(([vowel, side]) => [vowel, side.roots]));
  return { generatedRoots: generated.length, dictionaryRoots: dictionary.length, matchedDictionaryRoots, lengths, rows, vowelsOnlyGenerated };
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const percent = (count: number, of: number) => `${((100 * count) / of).toFixed(2)}%`;
const examples = (side: Side) => side.examples.map((label) => label.replaceAll("|", "\\|")).join("; ");
/** Follows a sequence that holds a vowel no dictionary root has. */
export const VOWEL_ONLY_GENERATED_MARK = "°";

/** The ranking table, one row per sequence, the first `top` rows. */
export function formatRanking(ranking: Ranking, top: number): string[] {
  const { generatedRoots, matchedDictionaryRoots, vowelsOnlyGenerated } = ranking;
  const mark = (sequence: string) => (sequence.split(" ").some((key) => vowelsOnlyGenerated.has(key)) ? ` ${VOWEL_ONLY_GENERATED_MARK}` : "");
  return [
    "| Rank | Sequence | Generated roots | Dictionary roots (length-matched share) | Ratio | Generated examples | Dictionary examples |",
    "| ---: | --- | ---: | ---: | ---: | --- | --- |",
    ...ranking.rows.slice(0, top).map((row, index) =>
      `| ${index + 1} | \`${row.sequence}\`${mark(row.sequence)} | ${row.generated.roots} (${percent(row.generated.roots, generatedRoots)}) | ` +
      `${row.dictionary.roots} (${percent(row.matchedRoots, matchedDictionaryRoots)}) | ${row.ratio.toFixed(1)} | ` +
      `${examples(row.generated)} | ${examples(row.dictionary)} |`),
  ];
}
