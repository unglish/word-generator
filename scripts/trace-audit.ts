/**
 * Counts what the traces of many words report: vowels in hiatus, glides after vowels, affixes and dropped codas.
 *
 *   npm run audit:trace -- [--count 50000] [--seed 42] [--morphology true]
 *
 * Prints the report as JSON.
 */
import { parseArgs } from "node:util";
import { createSeededRng, englishConfig, generateWord } from "../src/index.js";
import type { SyllableSnapshot } from "../src/core/trace.js";
import { isMain, wholeNumber } from "./lib/cli.js";

/** Vowel spellings that English hardly ever has. */
const TARGET_TRIGRAMS = ["iin", "iow", "aow", "eae", "eai", "eao", "eoe", "oou"];

type Counts = Record<string, number>;
type Shape = Record<"onset" | "nucleus" | "coda", readonly unknown[]>;

function add(counts: Counts, key: string | undefined): void {
  if (key !== undefined) counts[key] = (counts[key] ?? 0) + 1;
}

const perUnit = (count: number, units: number) => units > 0 ? count / units : 0;

/** Syllable boundaries, and how many of them have no consonant on either side. */
interface Boundaries { hiatus: number; boundaries: number }

function countBoundaries(total: Boundaries, syllables: readonly Shape[]): void {
  total.boundaries += syllables.length - 1;
  total.hiatus += syllables.filter(({ onset }, i) => i > 0 && !onset.length && !syllables[i - 1].coda.length).length;
}

const withRate = (total: Boundaries) => ({ ...total, hiatusRate: perUnit(total.hiatus, total.boundaries) });

export function auditTraces(count: number, seed: number, morphology: boolean) {
  const vowels = englishConfig.phonology.phonemeMaps.nucleus;
  const trigrams: Counts = {};
  let totalTrigrams = 0;
  const root: Boundaries = { hiatus: 0, boundaries: 0 };
  const final: Boundaries = { hiatus: 0, boundaries: 0 };
  let afterVowels = 0;
  let glidesAfterVowels = 0;
  const templates: Counts = {};
  const prefixes: Counts = {};
  const suffixes: Counts = {};
  const structural: Counts = {};
  const byViolation = { rule1: 0, rule2: 0, rule3: 0, multi: 0 };

  const countRoot = (syllables: readonly SyllableSnapshot[]) => {
    countBoundaries(root, syllables);
    const sounds = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
    const next = sounds.slice(1).filter((_, i) => vowels.has(sounds[i]));
    afterVowels += next.length;
    glidesAfterVowels += next.filter(sound => sound === "w" || sound === "j").length;
  };

  // One word at a time, because 200,000 words with their traces do not fit in memory.
  const rand = createSeededRng(seed);
  for (let i = 0; i < count; i++) {
    const { written, syllables, trace } = generateWord({ rand, morphology, trace: true });
    if (!trace) throw new Error("A traced word has no trace.");
    const spelling = written.clean.toLowerCase();
    totalTrigrams += Math.max(0, spelling.length - 2);
    for (let start = 0; start + 3 <= spelling.length; start++) add(trigrams, spelling.slice(start, start + 3));
    countBoundaries(final, syllables);
    for (const stage of trace.stages) if (stage.name === "generateSyllables") countRoot(stage.after);
    add(templates, trace.morphology?.template ?? "bare");
    add(prefixes, trace.morphology?.prefix);
    add(suffixes, trace.morphology?.suffix);
    for (const event of trace.structural) {
      add(structural, event.event);
      if (event.event === "sspBoundaryDrop") byViolation[event.violation]++;
    }
  }

  const { boundaries } = final;
  const targets = Object.fromEntries(TARGET_TRIGRAMS.map(trigram => [trigram, trigrams[trigram] ?? 0]));
  const extraHiatus = final.hiatus - root.hiatus;
  const extraBoundaries = boundaries - root.boundaries;
  const drops = structural.sspBoundaryDrop ?? 0;
  return {
    config: { count, seed, morphology },
    totalTrigrams,
    targets,
    targetSum: Object.values(targets).reduce((a, b) => a + b, 0),
    root: withRate(root),
    final: withRate(final),
    delta: { extraHiatus, extraBoundaries, extraHiatusRate: perUnit(extraHiatus, extraBoundaries) },
    glide: {
      rootVowelToGlideTransitions: glidesAfterVowels,
      rootTotalVowelTransitions: afterVowels,
      rootVowelToGlideRate: perUnit(glidesAfterVowels, afterVowels),
    },
    morphology: { templates, prefixes, suffixes },
    structural,
    ssp: {
      boundaries,
      drops,
      byViolation,
      totalDropRatePerBoundary: perUnit(drops, boundaries),
      dropRatePerBoundaryByViolation: Object.fromEntries(
        Object.entries(byViolation).map(([violation, dropped]) => [violation, perUnit(dropped, boundaries)]),
      ),
    },
  };
}

if (isMain(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      count: { type: "string", default: "50000" },
      seed: { type: "string", default: "42" },
      morphology: { type: "string", default: "true" },
    },
  });
  const report = auditTraces(wholeNumber(values.count, "--count"), Number(values.seed), values.morphology === "true");
  console.log(JSON.stringify(report, null, 2));
}
