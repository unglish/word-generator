import { foldOf } from "./real-word-score.js";
import {
  swapMayStart, type AlignmentInput, type AlignmentLimits, type AlignmentModel, type AlignmentSound,
  type PairKind, type Slot, type StressLevel,
} from "./writer-alignment.js";
import type { WriterRoot } from "./writer-roots.js";

export type Edge = "only" | "initial" | "medial" | "final";

/** One sound of an aligned pair: the CMU token behind it and where it sits in the root. */
export interface AlignedSound {
  sound: string;
  token: string;
  syllable: number;
  slot: Slot;
  stress: StressLevel;
  edge: Edge;
}

/** One aligned pair: `letters` spell `sounds`. The two sounds of a pair may sit in different syllables. */
export interface AlignedPair {
  letters: string;
  sounds: AlignedSound[];
}

/** One record of the aligned corpus, one line of `aligned.jsonl`. */
export interface AlignedRoot {
  spelling: string;
  fold: number;
  pairs: AlignedPair[];
}

export interface RootSounds extends AlignmentInput {
  sounds: Array<AlignmentSound & { token: string }>;
  syllableCount: number;
}

export interface Unaligned { spelling: string; reason: string }

const stressLevel = (mark: string | undefined): StressLevel =>
  mark === "ˈ" ? "primary" : mark === "ˌ" ? "secondary" : "unstressed";

export const edgeOf = (syllable: number, syllableCount: number): Edge =>
  syllableCount === 1 ? "only" : syllable === 0 ? "initial" : syllable === syllableCount - 1 ? "final" : "medial";

/** The aligner's input for one root, with the CMU token behind each sound. */
export function rootSounds(root: WriterRoot): RootSounds {
  const sounds = root.syllables.flatMap((syllable, index) => {
    const stress = stressLevel(syllable.stress);
    const slot = (name: Slot) => syllable[name].map((phoneme, k) =>
      ({ sound: phoneme.sound, token: root.phones[root.indices[index][name][k]].raw, syllable: index, slot: name, stress }));
    return [...slot("onset"), ...slot("nucleus"), ...slot("coda")];
  });
  return { letters: root.spelling, sounds, syllableCount: root.syllables.length };
}

export const pairKind = (pair: { letters: string; sounds: readonly unknown[] }): PairKind =>
  pair.sounds.length === 1 ? "group" : pair.letters.length === 1 ? "span" : "swap";

export function alignRoots(roots: readonly RootSounds[], model: AlignmentModel): { aligned: AlignedRoot[]; unaligned: Unaligned[] } {
  const aligned: AlignedRoot[] = [];
  const unaligned: Unaligned[] = [];
  for (const root of roots) {
    const segments = model.align(root);
    if (!segments) {
      unaligned.push({ spelling: root.letters, reason: `no alignment within ${model.limits.maxLetters} letters per sound and ${model.limits.maxSounds} sounds per letter` });
      continue;
    }
    const pairs = segments.map(segment => ({
      letters: root.letters.slice(segment.letterStart, segment.letterEnd),
      sounds: root.sounds.slice(segment.soundStart, segment.soundEnd).map(({ sound, token, syllable, slot, stress }) =>
        ({ sound, token, syllable, slot, stress, edge: edgeOf(syllable, root.syllableCount) })),
    }));
    aligned.push({ spelling: root.letters, fold: foldOf(root.letters), pairs });
  }
  return { aligned, unaligned };
}

/** Whether any alignment exists within `limits`, ignoring probabilities. */
export function hasAlignment(input: AlignmentInput, limits: Pick<AlignmentLimits, "maxLetters" | "maxSounds">): boolean {
  const n = input.letters.length;
  const m = input.sounds.length;
  const reach = Array.from({ length: n + 1 }, () => new Array<boolean>(m + 1).fill(false));
  reach[0][0] = true;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      for (let a = 1; a <= Math.min(limits.maxLetters, i) && !reach[i][j]; a++) reach[i][j] = reach[i - a][j - 1];
      for (let b = 2; b <= Math.min(limits.maxSounds, j) && !reach[i][j]; b++) reach[i][j] = reach[i - 1][j - b];
      if (!reach[i][j] && i >= 2 && j >= 2 && swapMayStart(input.sounds, j - 2)) reach[i][j] = reach[i - 2][j - 2];
    }
  }
  return reach[n][m];
}

/** The pair's sounds joined with a space, as `k s`. */
const soundKey = (pair: AlignedPair) => pair.sounds.map(({ sound }) => sound).join(" ");

/* ------------------------------------------------------------------ report */

/** Pairs counted, and the distinct roots they come from. Roots must be tallied one after another. */
interface Tally { count: number; roots: number; last: string; examples: string[] }
const EXAMPLES = 3;

function tally<K>(map: Map<K, Tally>, key: K, root: string) {
  let entry = map.get(key);
  if (!entry) map.set(key, entry = { count: 0, roots: 0, last: "", examples: [] });
  entry.count++;
  if (entry.last !== root) {
    entry.roots++;
    entry.last = root;
  }
  if (entry.examples.length < EXAMPLES && !entry.examples.includes(root)) entry.examples.push(root);
}

/** Most frequent first; ties by key. */
const ranked = <T extends { count: number }>(map: Map<string, T>) =>
  [...map].sort(([a, x], [b, y]) => y.count - x.count || (a < b ? -1 : a > b ? 1 : 0));

const percent = (part: number, whole: number) => whole ? `${(100 * part / whole).toFixed(1)}%` : "–";
const showPair = (pair: { letters: string; sounds: readonly string[] }) => `\`${pair.letters}\`=/${pair.sounds.join(" ")}/`;
export const showRoot = (root: AlignedRoot) =>
  `\`${root.spelling}\`: ${root.pairs.map(pair => `${pair.letters}=${soundKey(pair)}`).join(" · ")}`;
const pairKeyOf = (pair: AlignedPair) => `${pair.letters}\t${soundKey(pair)}`;
const splitPairKey = (key: string) => {
  const [letters, sounds] = key.split("\t");
  return { letters, sounds: sounds.split(" ") };
};

/** A table of pairs with their pair and root counts. */
const pairTable = (rows: ReadonlyArray<[string, Tally]>) => ["| Pair | Kind | Pairs | Roots | Examples |", "| --- | --- | ---: | ---: | --- |",
  ...rows.map(([key, entry]) => {
    const pair = splitPairKey(key);
    return `| ${showPair(pair)} | ${pairKind(pair)} | ${entry.count} | ${entry.roots} | ${entry.examples.join(", ")} |`;
  })];

export const CHECK_SOUNDS = ["k", "s", "ʃ", "i:", "eɪ", "ə", "ɪ", "t", "ɚ", "aɪ"] as const;
/** Sound pairs whose span probability the report shows: one-letter spellings and two that should stay apart. */
export const CHECK_SPANS = ["k s", "g z", "j u", "j ə", "u tʃ", "g j"] as const;
/** Letter pairs whose boundary probability the report shows: doubled letters, digraphs and a silent-e group. */
export const CHECK_GAPS = ["ll", "rr", "ea", "ey", "ee", "ne", "st", "sc"] as const;
const fixed = (value: number | undefined) => value === undefined ? "–" : value.toFixed(3);
export const SAMPLE_STEP = 500;
export const SAMPLE_SIZE = 40;
export const RARE_PAIRS = 30;
export const TOP_GROUPS = 30;

function groupsBySound(aligned: readonly AlignedRoot[]) {
  const bySound = new Map<string, Map<string, Tally>>();
  for (const root of aligned) {
    for (const pair of root.pairs) {
      const key = soundKey(pair);
      if (!bySound.has(key)) bySound.set(key, new Map());
      tally(bySound.get(key)!, pair.letters, root.spelling);
    }
  }
  return bySound;
}

function checkSection(aligned: readonly AlignedRoot[]): string[] {
  const bySound = groupsBySound(aligned);
  const lines = ["## Checks on the alignment", "", `### The ${TOP_GROUPS} most frequent letter groups for ${CHECK_SOUNDS.length} sounds`, "",
    "Single-sound pairs only. Pairs that cover two sounds are in their own table below.", ""];
  for (const sound of CHECK_SOUNDS) {
    const groups = ranked(bySound.get(sound) ?? new Map());
    const total = groups.reduce((sum, [, entry]) => sum + entry.count, 0);
    lines.push(`- **/${sound}/**, ${total} pairs, ${groups.length} letter groups: ${groups.slice(0, TOP_GROUPS)
      .map(([letters, entry]) => `\`${letters}\` ${entry.count} (${entry.examples[0]})`).join(", ")}.`);
  }
  lines.push("", `### Every ${SAMPLE_STEP}th aligned root`, "", `Roots 0, ${SAMPLE_STEP}, ${2 * SAMPLE_STEP}, … of the aligned corpus in population order, the first ${SAMPLE_SIZE}.`, "");
  for (let index = 0; index < aligned.length && index < SAMPLE_STEP * SAMPLE_SIZE; index += SAMPLE_STEP) {
    lines.push(`${index}. ${showRoot(aligned[index])}`);
  }
  const pairs = new Map<string, Tally>();
  for (const root of aligned) for (const pair of root.pairs) tally(pairs, pairKeyOf(pair), root.spelling);
  const rare = [...pairs].filter(([, entry]) => entry.count >= 2)
    .sort(([a, x], [b, y]) => x.count - y.count || (a < b ? -1 : a > b ? 1 : 0)).slice(0, RARE_PAIRS);
  lines.push("", `### The ${RARE_PAIRS} rarest pairs that occur at least twice`, "", "Rarest first by pair count; ties by letters, then sounds.", "", ...pairTable(rare));
  return lines;
}

function inventorySection(aligned: readonly AlignedRoot[], inventory: ReadonlySet<string>): string[] {
  const missing = new Map<string, Tally>();
  let tokens = 0;
  let known = 0;
  for (const root of aligned) {
    for (const pair of root.pairs) {
      if (pair.sounds.length !== 1) continue;
      tokens++;
      if (inventory.has(pairKeyOf(pair))) known++;
      else tally(missing, pairKeyOf(pair), root.spelling);
    }
  }
  const lines = ["### Agreement with the hand-set grapheme inventory", "",
    "The aligner never reads `src/elements/graphemes/`. This compares its single-sound pairs with that inventory afterwards.", "",
    `${known} of ${tokens} single-sound pair tokens (${percent(known, tokens)}) are a sound and letter group the inventory lists. ` +
    `${missing.size} distinct pairs are not listed. The 25 most frequent:`, ""];
  for (const [key, entry] of ranked(missing).slice(0, 25)) {
    lines.push(`- ${showPair(splitPairKey(key))}: ${entry.count} pairs in ${entry.roots} roots (${entry.examples.join(", ")})`);
  }
  return lines;
}

function twoSoundSection(aligned: readonly AlignedRoot[]): string[] {
  const pairs = new Map<string, Tally>();
  let roots = 0;
  for (const root of aligned) {
    const twoSound = root.pairs.filter(pair => pair.sounds.length > 1);
    if (twoSound.length) roots++;
    for (const pair of twoSound) tally(pairs, pairKeyOf(pair), root.spelling);
  }
  return ["### Pairs that cover two sounds", "",
    `${roots} of ${aligned.length} aligned roots (${percent(roots, aligned.length)}) have at least one. Most frequent first.`, "",
    ...pairTable(ranked(pairs))];
}

export interface AlignmentReportInput {
  preamble: readonly string[];
  model: AlignmentModel;
  population: number;
  aligned: readonly AlignedRoot[];
  unaligned: readonly Unaligned[];
  /** Roots with no alignment at all if each limit were one lower. */
  tighterLimits: { maxLetters: readonly string[]; maxSounds: readonly string[] };
  /** `letters\tsound` keys of the pairs the hand-set inventory lists, used only as a check. */
  inventory: ReadonlySet<string>;
}

export function formatAlignmentReport(input: AlignmentReportInput): string {
  const { model, aligned, unaligned, population, tighterLimits } = input;
  const { limits } = model;
  const kinds = new Map<PairKind, number>();
  for (const root of aligned) for (const pair of root.pairs) kinds.set(pairKind(pair), (kinds.get(pairKind(pair)) ?? 0) + 1);
  const pairTotal = [...kinds.values()].reduce((a, b) => a + b, 0);
  const longest = new Map<string, { count: number }>();
  for (const root of aligned) {
    for (const pair of root.pairs) {
      if (pair.letters.length === limits.maxLetters) longest.set(pair.letters, { count: (longest.get(pair.letters)?.count ?? 0) + 1 });
    }
  }
  const atLimit = [...longest.values()].reduce((sum, { count }) => sum + count, 0);
  const failing = new Set(unaligned.map(({ spelling }) => spelling));
  const newlyUnaligned = (spellings: readonly string[]) => {
    const extra = spellings.filter(spelling => !failing.has(spelling));
    return `${extra.length} more roots would have no alignment at all${extra.length ? ` (${extra.slice(0, 12).join(", ")}${extra.length > 12 ? ", …" : ""})` : ""}`;
  };
  const lines = [
    "# Writer alignment", "", ...input.preamble, "",
    "## Aligner", "",
    `- **Limits.** At most ${limits.maxLetters} letters spell one sound, and one letter spells at most ${limits.maxSounds} sounds. ` +
    `${atLimit} pairs use ${limits.maxLetters} letters (${ranked(longest).slice(0, 8).map(([letters, { count }]) => `\`${letters}\` ${count}`).join(", ")}${longest.size > 8 ? ", …" : ""}). ` +
    `With ${limits.maxLetters - 1} letters per sound, ${newlyUnaligned(tighterLimits.maxLetters)}, and those pairs would have to split differently. ` +
    `With ${limits.maxSounds - 1} sound per letter, ${newlyUnaligned(tighterLimits.maxSounds)}. ` +
    "A larger limit only adds candidates that the fit has to rule out.",
    `- **Iterations.** ${limits.firstStageIterations} in stage 1 and ${limits.secondStageIterations} in stage 2, fixed.`,
    `- **Final shares.** Expected chunks: group ${model.shares.group.toFixed(5)}, span ${model.shares.span.toFixed(5)}; a swap counts as two groups.`,
    `- **Span probability** of ${model.spanProbability.size} adjacent sound pairs: ${CHECK_SPANS.map(key => `/${key}/ ${fixed(model.spanProbability.get(key))}`).join(", ")}.`,
    `- **Boundary probability** of ${model.boundaryProbability.size} adjacent letter pairs: ${CHECK_GAPS.map(key => `\`${key}\` ${fixed(model.boundaryProbability.get(key))}`).join(", ")}.`,
    `- **Pairs.** ${pairTotal}: ${kinds.get("group") ?? 0} group, ${kinds.get("span") ?? 0} span, ${kinds.get("swap") ?? 0} swap.`,
    "", "| Stage | Iteration | Log score | Roots with no alignment |", "| ---: | ---: | ---: | ---: |",
    ...model.trace.map(({ stage, iteration, logScore, unaligned: none }) => `| ${stage} | ${iteration} | ${logScore.toFixed(1)} | ${none} |`),
    "", "## Coverage", "",
    `${aligned.length} of ${population} audited roots aligned (${percent(aligned.length, population)}). ${unaligned.length} did not:`, "",
    ...unaligned.map(({ spelling, reason }) => `- \`${spelling}\`: ${reason}.`),
    "", ...checkSection(aligned), "", ...inventorySection(aligned, input.inventory),
    "", ...twoSoundSection(aligned),
  ];
  return lines.join("\n") + "\n";
}

/** One JSON record per line, in population order. */
export const formatAlignedCorpus = (aligned: readonly AlignedRoot[]) => aligned.map(root => JSON.stringify(root)).join("\n") + "\n";
