/** Spell real roots with a writer, and count how often it gets them right (#604 W2). */
import type { LanguageConfig } from "../../src/config/language.js";
import { englishConfig } from "../../src/config/english.js";
import "../../src/core/writers/builtin.js";
import { configSections } from "../../src/core/config-sections.js";
import { createWriter, writeRoot } from "../../src/core/writers/registry.js";
import type { Syllable } from "../../src/types.js";
import { createSeededRng, type RNG } from "../../src/utils/random.js";
import { FOLD_COUNT, FOLD_KEY, foldOf, hash32 } from "./folds.js";
import type { CorpusRoot } from "./roots.js";
import { bump, type Tally } from "./tallies.js";

export const SEED_KEY = "writer-real-word-seed-v1";
export const REDUCED_VOWEL = "ə";

/** A target's writer seed depends on its spelling and the replicate alone. */
export const writerSeed = (spelling: string, replicate: number): number => hash32(`${SEED_KEY}:${replicate}:${spelling}`);

/** Letter trigrams with `^` and `$` word-edge markers. */
export function trigrams(spelling: string): string[] {
  const marked = `^${spelling}$`;
  return Array.from({ length: spelling.length }, (_, i) => marked.slice(i, i + 3));
}

/** The ordinary spellings, and how often each trigram occurs in them: in all, and in each fold. */
export function trigramReference(spellings: readonly string[]) {
  const total: Tally = new Map();
  const byFold = Array.from({ length: FOLD_COUNT }, (): Tally => new Map());
  for (const spelling of spellings) {
    for (const trigram of trigrams(spelling)) {
      bump(total, trigram);
      bump(byFold[foldOf(spelling)], trigram);
    }
  }
  return { spellings: new Set(spellings), total, byFold };
}
type TrigramReference = ReturnType<typeof trigramReference>;

/** Rare: some trigram occurs in no reference spelling outside the held-out fold. */
export const isRare = ({ total, byFold }: TrigramReference, spelling: string, heldOutFold: number): boolean =>
  trigrams(spelling).some(trigram => (total.get(trigram) ?? 0) === (byFold[heldOutFold].get(trigram) ?? 0));

const phonemes = new Map([...englishConfig.phonology.phonemes].reverse().map(phoneme => [phoneme.sound, phoneme]));
const STRESS_MARKS = { 0: undefined, 1: "ˈ", 2: "ˌ" } as const;

/** What a writer spells: the root in the generator's phonemes. A one-syllable root is stressed, as generated ones are. */
export function writerInput({ spelling, syllables }: CorpusRoot): Syllable[] {
  const phonemesOf = (slot: CorpusRoot["syllables"][number]["onset"]) => slot.map(({ sound }) => {
    const phoneme = phonemes.get(sound);
    if (!phoneme) throw new Error(`The generator has no /${sound}/, which ${spelling} needs.`);
    return phoneme;
  });
  return syllables.map(({ onset, nucleus, coda, stress }) => {
    const mark = syllables.length === 1 ? "ˈ" : STRESS_MARKS[stress];
    return { onset: phonemesOf(onset), nucleus: phonemesOf([nucleus]), coda: phonemesOf(coda), ...(mark && { stress: mark }) };
  });
}

/**
 * Spell roots the way the generator spells a bare lexical root, without root
 * selection, affixes or the root rime check. This is the only call into the
 * writer, through the writer seam (`docs/writer-seam.md`).
 */
export function createRootSpeller(config: LanguageConfig): (root: readonly Syllable[], rand: RNG) => string {
  const writer = createWriter(configSections(config).spelling);
  // Each call gets its own slots, so a writer that changes them cannot affect the next replicate.
  return (root, rand) => writeRoot(writer, { syllables: root.map(syllable =>
    ({ ...syllable, onset: [...syllable.onset], nucleus: [...syllable.nucleus], coda: [...syllable.coda] })), rand })
    .written.clean.toLowerCase();
}

export interface ScoringTarget {
  spelling: string;
  syllables: readonly Syllable[];
}
/** What the writer made of one target in one replicate, or why it made nothing. */
type Outcome =
  | { status: "failed"; message: string }
  | { status: "spelled"; exact: boolean; writerRare: boolean; realWord: boolean; duplicate: boolean };

export interface ScoredTarget {
  target: ScoringTarget;
  dictionaryRare: boolean;
  /** One per replicate. */
  outcomes: Outcome[];
}

/**
 * Spell every target once per replicate. Duplicates are found across all
 * targets in the same replicate. A call that throws leaves its target out of
 * that replicate.
 */
export function scoreRealWords(
  targets: readonly ScoringTarget[], reference: TrigramReference,
  spell: (target: ScoringTarget, rand: RNG) => string, replicates: number,
): ScoredTarget[] {
  if (!Number.isSafeInteger(replicates) || replicates < 1 || replicates % 2 === 0) {
    throw new Error("Replicates must be a positive odd integer so the median is one replicate's value.");
  }
  const scored = targets.map((target): ScoredTarget =>
    ({ target, dictionaryRare: isRare(reference, target.spelling, foldOf(target.spelling)), outcomes: [] }));
  for (let replicate = 0; replicate < replicates; replicate++) {
    const uses: Tally = new Map();
    const attempts = targets.map((target): { status: "failed"; message: string } | { status: "spelled"; spelling: string } => {
      try {
        const spelling = spell(target, createSeededRng(writerSeed(target.spelling, replicate)));
        bump(uses, spelling);
        return { status: "spelled", spelling };
      } catch (error) {
        return { status: "failed", message: error instanceof Error ? error.message : String(error) };
      }
    });
    for (const [index, attempt] of attempts.entries()) {
      const { spelling: expected } = targets[index];
      scored[index].outcomes.push(attempt.status === "failed" ? attempt : {
        status: "spelled",
        exact: attempt.spelling === expected,
        writerRare: isRare(reference, attempt.spelling, foldOf(expected)),
        realWord: attempt.spelling !== expected && reference.spellings.has(attempt.spelling),
        duplicate: (uses.get(attempt.spelling) ?? 0) > 1,
      });
    }
  }
  return scored;
}

type WriterMeasure = Exclude<keyof Extract<Outcome, { status: "spelled" }>, "status">;

const percent = (part: number, whole: number): number[] => whole ? [100 * part / whole] : [];

/** The percentage of spelled targets that have a measure, for each replicate that spelled any, lowest first. */
export function rates(scored: readonly ScoredTarget[], measure: WriterMeasure): number[] {
  const replicates = scored[0]?.outcomes.length ?? 0;
  return Array.from({ length: replicates }, (_, replicate) => {
    const spelled = scored.flatMap(({ outcomes: { [replicate]: outcome } }) => outcome.status === "spelled" ? [outcome] : []);
    return percent(spelled.filter(outcome => outcome[measure]).length, spelled.length);
  }).flat().sort((a, b) => a - b);
}

/** The median, and the range if there is more than one value. */
export function formatRate(values: readonly number[]): string {
  if (!values.length) return "–";
  const [low, median, high] = [0, Math.floor(values.length / 2), values.length - 1].map(at => values[at].toFixed(1));
  return values.length === 1 ? `${median}%` : `${median}% (${low}–${high})`;
}

const DEFINITIONS = [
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
];

const hasReducedVowel = ({ target }: ScoredTarget): boolean =>
  target.syllables.some(({ nucleus }) => nucleus.some(({ sound }) => sound === REDUCED_VOWEL));
const GROUPS: [title: string, holds: (scored: ScoredTarget) => boolean][] = [
  ["All roots", () => true],
  [`Roots without a reduced vowel (/${REDUCED_VOWEL}/)`, scored => !hasReducedVowel(scored)],
  [`Roots with a reduced vowel (/${REDUCED_VOWEL}/)`, hasReducedVowel],
];
const LENGTHS: [label: string, holds: (syllables: number) => boolean][] = [
  ["1", n => n === 1], ["2", n => n === 2], ["3", n => n === 3], ["4 or more", n => n >= 4], ["All", () => true],
];

/** `preamble` holds the run's inputs and population; the rest is fixed by the score. */
export function formatReport(scored: readonly ScoredTarget[], preamble: readonly string[]): string {
  const row = (label: string, rows: readonly ScoredTarget[]) => {
    const dictionaryRare = percent(rows.filter(target => target.dictionaryRare).length, rows.length);
    const cells = [rates(rows, "exact"), rates(rows, "writerRare"), dictionaryRare, rates(rows, "realWord"), rates(rows, "duplicate")];
    return `| ${label} | ${rows.length} | ${cells.map(formatRate).join(" | ")} |`;
  };
  const errors = Array.from({ length: scored[0]?.outcomes.length ?? 0 }, (_, replicate) =>
    scored.flatMap(({ target, outcomes: { [replicate]: outcome } }) =>
      outcome.status === "failed" ? [`- \`${target.spelling}\`, replicate ${replicate}: ${outcome.message}`] : [])).flat();
  return [
    "# Writer real-word score", "", ...preamble, "", "## Definitions", "", ...DEFINITIONS,
    ...GROUPS.flatMap(([title, holds]) => {
      const group = scored.filter(holds);
      return [
        "", `## ${title}`, "",
        "| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
        ...LENGTHS.map(([label, fits]) => row(label, group.filter(({ target }) => fits(target.syllables.length)))),
      ];
    }),
    "", "## Writer errors", "",
    `${errors.length} of ${scored.reduce((total, { outcomes }) => total + outcomes.length, 0)} calls threw.`, ...errors,
  ].join("\n") + "\n";
}
