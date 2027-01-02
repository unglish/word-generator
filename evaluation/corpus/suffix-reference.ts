/** Count which suffixes follow each kind of root, for the table that chooses a suffix. */
import { lexiconReference } from "../../src/config/data/american/lexicon-reference.js";
import { inflectionContexts } from "../../src/core/morphology/inflection-model.js";
import { withLengthKeys } from "../../src/core/morphology/inflections.js";
import { suffixLift, type FittedSuffixes } from "../../src/core/morphology/suffix-choice.js";
import { englishConfig } from "../../src/index.js";
import { hash32 } from "./folds.js";
import { tokensOf, type CorpusRoot } from "./roots.js";
import { bumpIn, rows, sum, type Tallies, type Tally } from "./tallies.js";

export interface SuffixObservation {
  suffix: string;
  /** Holds out every form of a pronunciation together. */
  fold: number;
  contexts: string[];
}

const FOLDS = 5;
/** Fold rows with fewer forms back into the broader context. */
const MIN_FORMS = 3;
/** The whole last syllable adds many rows, so keep the common ones, such as -tion. */
const MIN_SYLLABLE_FORMS = 20;
/** An ending with this many forms and no -ed or -ing never takes them. */
const MIN_NEVER_FORMS = 20;
const VERB_SUFFIXES = ["ed", "ing"];
/** 8 to 24 score within 0.01 bits of each other. */
const PRIOR_PER_SUFFIX = 12;
/** Too few forms to say which roots a suffix prefers, so it keeps its usual weight. */
export const MIN_SUFFIX_FORMS = 20;

/** How often each of the generator's suffixes occurs. The reference counts -ation, -ition and -ution as -tion. */
const measured: Readonly<Record<string, number>> = lexiconReference.affixFrequencies;
export const suffixFrequencies: Readonly<Record<string, number>> = Object.fromEntries((englishConfig.morphology?.suffixes ?? [])
  .filter(({ written }) => Object.hasOwn(measured, written)).map(({ written }) => [written, measured[written]]));
const longestFirst = Object.keys(suffixFrequencies).filter(written => written !== "s").sort((a, b) => b.length - a.length);
const prefixes = ["", "un", "re", "dis", "pre", "over", "out", "mis", "in", "im"];

/**
 * The generator suffix a word form ends in, or undefined for a bare or
 * prefix-only form. The archived roots link each form to its stem, so -ed and
 * -ing identify themselves. -s counts only if the stem explains the spelling,
 * which excludes -ness, -less and -ous.
 */
export function suffixOf(stem: string, surface: string): string | undefined {
  const isForm = (written: string) => prefixes.some(prefix => prefix + written === surface);
  if (isForm(stem)) return undefined;
  if (isForm(`${stem}s`) || isForm(`${stem}es`) || (stem.endsWith("y") && isForm(`${stem.slice(0, -1)}ies`))) return "s";
  // Industrial is industry + -al, but adverbial is adverb + -ial.
  return longestFirst.find(suffix => surface.endsWith(suffix) && !(stem.endsWith("y") && suffix.startsWith("i")
    && longestFirst.includes(suffix.slice(1))));
}

const STRESS_MARKS = { 0: undefined, 1: "ˈ", 2: "ˌ" } as const;

/** What the generator looks a root up by: its length, its final stress and its last syllable. */
function contextsOf({ spelling, syllables }: CorpusRoot): string[] {
  const last = syllables.at(-1);
  if (!last) throw new Error(`No syllable in ${spelling}.`);
  const sounds = (slot: CorpusRoot["syllables"][number]["onset"]) => slot.map(({ sound }) => sound);
  const contexts = inflectionContexts(syllables.length, STRESS_MARKS[last.stress], sounds(last.onset), [last.nucleus.sound], sounds(last.coda), true);
  // Short and long roots can share a syllable (party, property), so count it by length only.
  return withLengthKeys(contexts, syllables.length).filter(key => !/^syllable [PSU] /.test(key));
}

export function collectSuffixes(roots: readonly CorpusRoot[]): SuffixObservation[] {
  return roots.flatMap(root => {
    const contexts = contextsOf(root);
    const fold = hash32(tokensOf(root).join(" ")) % FOLDS;
    return root.surfaces.flatMap(surface => {
      const suffix = suffixOf(root.spelling, surface);
      return suffix ? [{ suffix, fold, contexts }] : [];
    });
  });
}

/** `frequencies` counts each suffix in the whole reference, which `observations` may be a part of. */
export function fitSuffixes(observations: readonly SuffixObservation[], frequencies = suffixFrequencies): FittedSuffixes {
  const totals: Tally = new Map();
  const contexts: Tallies = new Map();
  for (const { suffix, contexts: keys } of observations) {
    if (!(frequencies[suffix] >= MIN_SUFFIX_FORMS)) continue;
    totals.set(suffix, (totals.get(suffix) ?? 0) + 1);
    for (const key of keys) bumpIn(contexts, key, suffix);
  }
  const counts = (row: Tally) => rows(row, count => count);
  const select = (isKept: (key: string, forms: number, row: Tally) => boolean): Tallies =>
    new Map([...contexts].filter(([key, row]) => isKept(key, sum(row.values()), row)));
  return {
    priorPerSuffix: PRIOR_PER_SUFFIX,
    totals: counts(totals),
    contexts: rows(select((key, forms) => forms >= (key.startsWith("syllable ") ? MIN_SYLLABLE_FORMS : MIN_FORMS)), counts),
    never: rows(select((key, forms, row) => /^(rime|syllable) /.test(key) && forms >= MIN_NEVER_FORMS
      && !VERB_SUFFIXES.some(suffix => row.has(suffix))), () => VERB_SUFFIXES),
  };
}

/** Held-out bits per suffixed form, with the contexts or from the totals alone. Lower is better. */
export function scoreSuffixes(observations: readonly SuffixObservation[], frequencies = suffixFrequencies) {
  const bits = { overall: 0, fitted: 0 };
  for (let fold = 0; fold < FOLDS; fold++) {
    const model = fitSuffixes(observations.filter(row => row.fold !== fold), frequencies);
    const all = sum(Object.values(model.totals));
    for (const { suffix, contexts } of observations.filter(row => row.fold === fold)) {
      // A suffix absent from training gets the share of half an observation,
      // and one ruled out by `never` keeps a thousandth of its usual share.
      const share = (model.totals[suffix] ?? 0.5) / all;
      bits.overall -= Math.log2(share);
      bits.fitted -= Math.log2(share * (suffixLift(model, contexts)(suffix) || 1e-3));
    }
  }
  return { overall: bits.overall / observations.length, fitted: bits.fitted / observations.length };
}

/** The table as its file holds it: one context per line. */
export function formatSuffixes({ source, digest }: { source: string; digest: string }, model: FittedSuffixes): string {
  const lines = (table: object) => Object.entries(table).map(([key, row]) => `    ${JSON.stringify(key)}: ${JSON.stringify(row)}`).join(",\n");
  return `{
  "source": ${JSON.stringify(source)},
  "digest": ${JSON.stringify(digest)},
  "priorPerSuffix": ${model.priorPerSuffix},
  "totals": ${JSON.stringify(model.totals)},
  "contexts": {
${lines(model.contexts)}
  },
  "never": {
${lines(model.never ?? {})}
  }
}
`;
}
