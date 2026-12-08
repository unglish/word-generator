import { createHash } from "node:crypto";
import type { Phoneme, Syllable } from "../../src/types.js";
import { fitIdentity } from "./fit-tables.js";
import type { inferSyllables } from "./syllabified-reference.js";
import type { MappedPhone } from "./variety-adapter.js";

export const REAL_WORD_SCORE_VERSION = "writer-real-word-score-v1";
export const FOLD_COUNT = 10;
export const FOLD_KEY = "writer-real-word-fold-v1";
export const SEED_KEY = "writer-real-word-seed-v1";
export const BUCKETS = ["1", "2", "3", "4+"] as const;
export type Bucket = typeof BUCKETS[number];
export const REDUCED_VOWEL = "ə";

const hashU32 = (text: string) => createHash("sha256").update(text).digest().readUInt32BE(0);

/** A spelling's hold-out fold depends on the spelling alone, never on list position. */
export const foldOf = (spelling: string) => hashU32(`${FOLD_KEY}:${spelling}`) % FOLD_COUNT;

/** A target's writer seed depends on its spelling and the replicate alone. */
export const writerSeed = (spelling: string, replicate: number) => hashU32(`${SEED_KEY}:${replicate}:${spelling}`);

export const bucketOf = (syllableCount: number): Bucket => syllableCount >= 4 ? "4+" : String(syllableCount) as Bucket;

/** Letter trigrams with `^` and `$` word-edge markers. */
export function trigrams(spelling: string): string[] {
  const marked = `^${spelling}$`;
  return Array.from({ length: Math.max(0, marked.length - 2) }, (_, i) => marked.slice(i, i + 3));
}

export interface TrigramReference {
  spellings: ReadonlySet<string>;
  total: ReadonlyMap<string, number>;
  byFold: ReadonlyArray<ReadonlyMap<string, number>>;
}

export function trigramReference(spellings: readonly string[]): TrigramReference {
  const total = new Map<string, number>();
  const byFold = Array.from({ length: FOLD_COUNT }, () => new Map<string, number>());
  for (const spelling of spellings) {
    const fold = byFold[foldOf(spelling)];
    for (const trigram of trigrams(spelling)) {
      total.set(trigram, (total.get(trigram) ?? 0) + 1);
      fold.set(trigram, (fold.get(trigram) ?? 0) + 1);
    }
  }
  return { spellings: new Set(spellings), total, byFold };
}

/** Rare: some trigram occurs in no reference spelling outside the held-out fold. */
export function isRare(reference: TrigramReference, spelling: string, heldOutFold: number): boolean {
  const heldOut = reference.byFold[heldOutFold];
  return trigrams(spelling).some(trigram => (reference.total.get(trigram) ?? 0) - (heldOut.get(trigram) ?? 0) < 1);
}

export type RootSyllables = { status: "mapped"; syllables: Syllable[] } | { status: "unmapped"; sounds: string[] };

const stressMark = (phone: MappedPhone): Syllable["stress"] =>
  phone.stress === 1 ? "ˈ" : phone.stress === 2 ? "ˌ" : undefined;

/**
 * Writer input for one inferred root. Sounds follow the E2 fitting identity
 * (`fitIdentity`). Each syllable takes its nucleus's CMU stress. A one-syllable
 * root takes primary stress, as every generated monosyllable does.
 */
export function rootSyllables(phones: readonly MappedPhone[], analysis: ReturnType<typeof inferSyllables>,
  phonemeOf: (sound: string) => Phoneme | undefined): RootSyllables {
  if (analysis.status !== "inferred") throw new Error("Writer input requires an inferred syllabification.");
  const unmapped: string[] = [];
  const slot = (indices: readonly number[]) => indices.flatMap(index => {
    const sound = fitIdentity(phones[index]);
    const phoneme = sound === null ? undefined : phonemeOf(sound);
    if (!phoneme) unmapped.push(phones[index].raw);
    return phoneme ? [phoneme] : [];
  });
  const syllables = analysis.syllables.map(({ onset, nucleus, coda }) => {
    const stress = analysis.syllables.length === 1 ? "ˈ" : stressMark(phones[nucleus[0]]);
    return { onset: slot(onset), nucleus: slot(nucleus), coda: slot(coda), ...(stress ? { stress } : {}) };
  });
  return unmapped.length ? { status: "unmapped", sounds: unmapped } : { status: "mapped", syllables };
}

export const hasReducedVowel = (syllables: readonly Syllable[]) =>
  syllables.some(syllable => syllable.nucleus.some(phoneme => phoneme.sound === REDUCED_VOWEL));

export interface ScoringTarget {
  spelling: string;
  syllableCount: number;
  reducedVowel: boolean;
}

export const MEASURES = ["exact", "writerRare", "dictionaryRare", "realWord", "duplicate"] as const;
export type Measure = typeof MEASURES[number];

export interface Cell {
  targets: number;
  /** Per replicate: targets whose writer call returned a spelling. */
  spelled: number[];
  /** Per replicate count for the writer measures, and one count for `dictionaryRare`. */
  counts: Record<Measure, number[]>;
}

export const GROUPS = ["all", "withoutReduced", "withReduced"] as const;
export type Group = typeof GROUPS[number];
export const ROWS = [...BUCKETS, "all"] as const;
export type Row = typeof ROWS[number];

export interface ScoreResult {
  replicates: number;
  cells: Record<Group, Record<Row, Cell>>;
  errors: Array<{ spelling: string; replicate: number; message: string }>;
}

function emptyCell(replicates: number): Cell {
  const zeros = () => Array<number>(replicates).fill(0);
  return { targets: 0, spelled: zeros(), counts: { exact: zeros(), writerRare: zeros(), dictionaryRare: [0], realWord: zeros(), duplicate: zeros() } };
}

const groupsOf = (target: ScoringTarget): Group[] => ["all", target.reducedVowel ? "withReduced" : "withoutReduced"];

/**
 * Spell every target once per replicate and count the measures. Duplicates
 * are counted across all targets in the same replicate. A thrown writer call
 * is recorded as an error, with its message, and leaves that target out of
 * that replicate.
 */
export function scoreRealWords<T extends ScoringTarget>(targets: readonly T[], reference: TrigramReference,
  spell: (target: T, seed: number) => string, replicates: number): ScoreResult {
  if (!Number.isSafeInteger(replicates) || replicates < 1 || replicates % 2 === 0) {
    throw new Error("Replicates must be a positive odd integer so the median is one replicate's value.");
  }
  const cells = Object.fromEntries(GROUPS.map(group =>
    [group, Object.fromEntries(ROWS.map(row => [row, emptyCell(replicates)]))])) as ScoreResult["cells"];
  const errors: ScoreResult["errors"] = [];
  const keys = targets.map(target => groupsOf(target).flatMap(group =>
    [cells[group][bucketOf(target.syllableCount)], cells[group].all]));

  for (const [index, target] of targets.entries()) {
    const rare = isRare(reference, target.spelling, foldOf(target.spelling));
    for (const cell of keys[index]) {
      cell.targets++;
      if (rare) cell.counts.dictionaryRare[0]++;
    }
  }
  for (let replicate = 0; replicate < replicates; replicate++) {
    const outputs = targets.map(target => {
      try {
        return spell(target, writerSeed(target.spelling, replicate));
      } catch (error) {
        errors.push({ spelling: target.spelling, replicate, message: error instanceof Error ? error.message : String(error) });
        return null;
      }
    });
    const uses = new Map<string, number>();
    for (const output of outputs) if (output !== null) uses.set(output, (uses.get(output) ?? 0) + 1);
    for (const [index, target] of targets.entries()) {
      const output = outputs[index];
      if (output === null) continue;
      const hits: Record<Exclude<Measure, "dictionaryRare">, boolean> = {
        exact: output === target.spelling,
        writerRare: isRare(reference, output, foldOf(target.spelling)),
        realWord: output !== target.spelling && reference.spellings.has(output),
        duplicate: (uses.get(output) ?? 0) > 1,
      };
      for (const cell of keys[index]) {
        cell.spelled[replicate]++;
        for (const [measure, hit] of Object.entries(hits) as Array<[Measure, boolean]>) if (hit) cell.counts[measure][replicate]++;
      }
    }
  }
  return { replicates, cells, errors };
}

/** Per-replicate percentages, sorted ascending. */
export function rates(cell: Cell, measure: Measure): number[] {
  if (measure === "dictionaryRare") return cell.targets ? [100 * cell.counts.dictionaryRare[0] / cell.targets] : [];
  return cell.counts[measure].flatMap((count, replicate) =>
    cell.spelled[replicate] ? [100 * count / cell.spelled[replicate]] : []).sort((a, b) => a - b);
}

export function formatRate(values: readonly number[]): string {
  if (!values.length) return "–";
  const median = values[Math.floor(values.length / 2)].toFixed(1);
  if (values.length === 1) return `${median}%`;
  return `${median}% (${values[0].toFixed(1)}–${values.at(-1)!.toFixed(1)})`;
}

export const DEFINITIONS = [
  "Each writer measure is the median over the replicates, with the lowest and highest replicate in brackets.",
  "Its denominator is the roots the writer spelled in that replicate. A writer call that throws counts as an error and leaves the root out of that replicate.",
  "",
  "- **Exact.** The writer's spelling equals the root's dictionary spelling.",
  "- **Writer rare.** One of the writer spelling's letter trigrams, with `^` and `$` edge markers, occurs in no reference spelling outside the target root's fold.",
  "- **Dictionary rare.** The same test applied to the root's own dictionary spelling. It does not depend on the writer, so it has one value.",
  "- **Real word.** The writer's spelling is a reference spelling other than the target root's spelling. No fold is held out.",
  "- **Duplicate.** The writer's spelling equals the spelling it gave at least one other root in the same replicate. Collisions are counted across all scored roots, then reported in each root's row.",
  "- **Read-back.** Not measured. Exploration WX2 in #604 has not defined it.",
  "",
  `The reference is the ordinary spelling list. A spelling's fold is the first four bytes of SHA-256 of \`${FOLD_KEY}:<spelling>\`, read as an unsigned big-endian integer, modulo ${FOLD_COUNT}.`,
  `The writer's seed for a root in replicate r is the first four bytes of SHA-256 of \`${SEED_KEY}:<r>:<spelling>\`, read the same way and passed to \`createSeededRng\`. Replicates count from 0.`,
] as const;

const GROUP_TITLES: Record<Group, string> = {
  all: "All roots",
  withoutReduced: `Roots without a reduced vowel (/${REDUCED_VOWEL}/)`,
  withReduced: `Roots with a reduced vowel (/${REDUCED_VOWEL}/)`,
};

function table(cells: Record<Row, Cell>): string[] {
  const header = "| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |";
  const lines = [header, "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"];
  for (const row of ROWS) {
    const cell = cells[row];
    const label = row === "all" ? "All" : row === "4+" ? "4 or more" : row;
    lines.push(`| ${label} | ${cell.targets} | ${MEASURES.map(measure => formatRate(rates(cell, measure))).join(" | ")} |`);
  }
  return lines;
}

/** `preamble` holds the run's inputs and population; the rest is fixed by the score. */
export function formatReport(result: ScoreResult, preamble: readonly string[]): string {
  const lines = ["# Writer real-word score", "", ...preamble, "", "## Definitions", "", ...DEFINITIONS];
  for (const group of GROUPS) lines.push("", `## ${GROUP_TITLES[group]}`, "", ...table(result.cells[group]));
  lines.push("", "## Writer errors", "", `${result.errors.length} of ${result.cells.all.all.targets * result.replicates} calls threw.`);
  for (const { spelling, replicate, message } of result.errors) lines.push(`- \`${spelling}\`, replicate ${replicate}: ${message}`);
  return lines.join("\n") + "\n";
}
