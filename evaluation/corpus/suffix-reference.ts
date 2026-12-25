import { englishConfig } from "../../src/index.js";
import { lexiconReference } from "../../src/config/data/american/lexicon-reference.js";
import { withLengthKeys } from "../../src/core/morphology/inflections.js";
import { suffixLift, type FittedSuffixes, type SuffixCounts } from "../../src/core/morphology/suffix-choice.js";
import type { MappedRootRow } from "./fit-tables.js";
import { hasSuffix, inflectionOf, readMappedRoots, rootContexts } from "./inflection-reference.js";

export interface SuffixObservation {
  suffix: string;
  /** Holds out every form of a pronunciation together. */
  fold: number;
  contexts: string[];
}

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

// The reference counts -ation, -ition and -ution as -tion.
const frequencies: Readonly<Record<string, number>> = lexiconReference.affixFrequencies;
const measured = englishConfig.morphology!.suffixes.map(affix => affix.written)
  .filter(written => Object.hasOwn(frequencies, written));
const longestFirst = measured.filter(written => written !== "s").sort((a, b) => b.length - a.length);

/** The generator suffix a surface ends in, or undefined for a bare or prefix-only form. */
export function suffixOf(stem: string, surface: string): string | undefined {
  if (!hasSuffix(stem, surface)) return;
  if (inflectionOf(stem, surface) === "s") return "s";
  // Industrial is industry + -al, but adverbial is adverb + -ial.
  return longestFirst.find(suffix => surface.endsWith(suffix) && !(stem.endsWith("y") && suffix.startsWith("i")
    && longestFirst.includes(suffix.slice(1))));
}

export function collectSuffixes(roots: readonly MappedRootRow[]): SuffixObservation[] {
  return roots.flatMap(root => {
    const { length, fold, ...rest } = rootContexts(root);
    // Short and long roots can share a syllable (party, property), so count it by length only.
    const contexts = withLengthKeys(rest.contexts, length).filter(key => !/^syllable [PSU] /.test(key));
    return root.surfaces.flatMap(({ spelling }) => {
      const suffix = suffixOf(root.source.spelling, spelling);
      return suffix ? [{ suffix, fold, contexts }] : [];
    });
  });
}

/** `measuredFrequencies` counts each suffix in the whole reference, which `rows` may be a part of. */
export function fitSuffixes(rows: readonly SuffixObservation[], measuredFrequencies = frequencies): FittedSuffixes {
  const totals: Record<string, number> = {};
  for (const { suffix } of rows) {
    if (measuredFrequencies[suffix] >= MIN_SUFFIX_FORMS) totals[suffix] = (totals[suffix] ?? 0) + 1;
  }
  const contexts = new Map<string, Record<string, number>>();
  for (const { suffix, contexts: keys } of rows) {
    if (!totals[suffix]) continue;
    for (const key of keys) {
      const row = contexts.get(key) ?? {};
      row[suffix] = (row[suffix] ?? 0) + 1;
      contexts.set(key, row);
    }
  }
  const size = (row: SuffixCounts) => Object.values(row).reduce((sum, n) => sum + n, 0);
  const sorted = <T>(entries: [string, T][]) => Object.fromEntries(entries.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  const kept = [...contexts].filter(([key, row]) => size(row) >= (key.startsWith("syllable ") ? MIN_SYLLABLE_FORMS : MIN_FORMS));
  const never = kept.filter(([key, row]) => /^(rime|syllable) /.test(key) && size(row) >= MIN_NEVER_FORMS
    && !VERB_SUFFIXES.some(suffix => row[suffix]));
  return {
    priorPerSuffix: PRIOR_PER_SUFFIX,
    totals: sorted(Object.entries(totals)),
    contexts: sorted(kept.map(([key, row]) => [key, sorted(Object.entries(row))])),
    never: sorted(never.map(([key]) => [key, VERB_SUFFIXES])),
  };
}

/** Held-out bits per suffixed form. Lower is better. */
export function scoreSuffixes(
  rows: readonly SuffixObservation[], keep: (key: string) => boolean = () => true, measuredFrequencies = frequencies,
): number {
  let bits = 0;
  for (let fold = 0; fold < 5; fold++) {
    const model = fitSuffixes(rows.filter(row => row.fold !== fold), measuredFrequencies);
    const all = Object.values(model.totals).reduce((sum, n) => sum + n, 0);
    const scores = new Map<string, number>();
    for (const { suffix, fold: held, contexts } of rows) {
      if (held !== fold) continue;
      const keys = contexts.filter(keep);
      const id = [suffix, ...keys].join("|");
      let score = scores.get(id);
      if (score === undefined) {
        // A suffix absent from training gets the share of half an observation,
        // and one ruled out by `never` keeps a thousandth of its usual share.
        const overall = (model.totals[suffix] ?? 0.5) / all;
        score = -Math.log2(overall * (suffixLift(model, keys)(suffix) || 1e-3));
        scores.set(id, score);
      }
      bits += score;
    }
  }
  return bits / rows.length;
}

/** The table as its file holds it: one context per line. */
export function formatSuffixes({ source, digest }: { source: string; digest: string }, model: FittedSuffixes): string {
  const rows = (counts: object) => Object.entries(counts).map(([key, row]) => `    ${JSON.stringify(key)}: ${JSON.stringify(row)}`);
  return `{
  "source": ${JSON.stringify(source)},
  "digest": ${JSON.stringify(digest)},
  "priorPerSuffix": ${model.priorPerSuffix},
  "totals": ${JSON.stringify(model.totals)},
  "contexts": {
${rows(model.contexts).join(",\n")}
  },
  "never": {
${rows(model.never!).join(",\n")}
  }
}
`;
}

/** Every suffix total must match the generator's own frequency table. */
export function readSuffixReference() {
  const { source, digest, roots } = readMappedRoots();
  const observations = collectSuffixes(roots);
  for (const written of measured) {
    const count = observations.filter(row => row.suffix === written).length;
    if (count !== frequencies[written]) throw new Error(`Unexpected -${written} count: ${count}, not ${frequencies[written]}`);
  }
  return { source, digest, observations };
}
