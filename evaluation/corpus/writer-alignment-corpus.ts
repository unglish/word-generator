import { FOLD_COUNT, foldOf } from "./real-word-score.js";
import {
  ALIGNMENT_VERSION, swapMayStart, type AlignmentInput, type AlignmentLimits, type AlignmentModel, type AlignmentSound,
  type PairKind, type Slot, type StressLevel,
} from "./writer-alignment.js";
import type { WriterRoot } from "./writer-roots.js";

export type Edge = "only" | "initial" | "medial" | "final";

/**
 * One aligned pair. `syllable`, `stress` and `edge` describe the syllable of
 * the pair's first sound. `slots` has one entry per sound; a later sound sits
 * in the next syllable when its slot is `onset` and the slot before it is not.
 */
export interface AlignedPair {
  letters: string;
  sounds: string[];
  tokens: string[];
  syllable: number;
  slots: Slot[];
  stress: StressLevel;
  edge: Edge;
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

export const pairKind = (pair: Pick<AlignedPair, "letters" | "sounds">): PairKind =>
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
    const pairs = segments.map(segment => {
      const sounds = root.sounds.slice(segment.soundStart, segment.soundEnd);
      const [first] = sounds;
      return {
        letters: root.letters.slice(segment.letterStart, segment.letterEnd),
        sounds: sounds.map(sound => sound.sound),
        tokens: sounds.map(sound => sound.token),
        syllable: first.syllable,
        slots: sounds.map(sound => sound.slot),
        stress: first.stress,
        edge: edgeOf(first.syllable, root.syllableCount),
      };
    });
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

export const soundKey = (sounds: readonly string[]) => sounds.join(" ");
export const contextKey = (pair: AlignedPair) => `${pair.slots.join("+")}|${pair.stress}|${pair.edge}`;

type FoldCounts = number[];
/** Letter-group counts per fold. A fit that holds out fold k uses the sum minus entry k. */
export interface CountTables {
  version: string;
  folds: number;
  /** sounds → letters → counts per fold. */
  contextFree: Record<string, Record<string, FoldCounts>>;
  /** sounds → `slots|stress|edge` → letters → counts per fold. */
  byContext: Record<string, Record<string, Record<string, FoldCounts>>>;
}

const byKey = <T>(entries: Iterable<[string, T]>) => [...entries].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);

const sortedRecord = <T, U>(map: ReadonlyMap<string, T>, convert: (value: T) => U): Record<string, U> =>
  Object.fromEntries(byKey(map).map(([key, value]) => [key, convert(value)]));
const same = <T>(value: T) => value;

export function countTables(aligned: readonly AlignedRoot[]): CountTables {
  const contextFree = new Map<string, Map<string, FoldCounts>>();
  const byContext = new Map<string, Map<string, Map<string, FoldCounts>>>();
  const bump = (map: Map<string, FoldCounts>, letters: string, fold: number) => {
    let counts = map.get(letters);
    if (!counts) map.set(letters, counts = new Array<number>(FOLD_COUNT).fill(0));
    counts[fold]++;
  };
  const child = <V>(map: Map<string, V>, key: string, make: () => V) => {
    let value = map.get(key);
    if (value === undefined) map.set(key, value = make());
    return value;
  };
  for (const { fold, pairs } of aligned) {
    for (const pair of pairs) {
      const sounds = soundKey(pair.sounds);
      bump(child(contextFree, sounds, () => new Map()), pair.letters, fold);
      bump(child(child(byContext, sounds, () => new Map()), contextKey(pair), () => new Map()), pair.letters, fold);
    }
  }
  return {
    version: ALIGNMENT_VERSION,
    folds: FOLD_COUNT,
    contextFree: sortedRecord(contextFree, letters => sortedRecord(letters, same)),
    byContext: sortedRecord(byContext, contexts => sortedRecord(contexts, letters => sortedRecord(letters, same))),
  };
}

/* ------------------------------------------------------------------ report */

interface Tally { count: number; examples: string[] }
const EXAMPLES = 3;

function tally<K>(map: Map<K, Tally>, key: K, example: string) {
  let entry = map.get(key);
  if (!entry) map.set(key, entry = { count: 0, examples: [] });
  entry.count++;
  if (entry.examples.length < EXAMPLES && !entry.examples.includes(example)) entry.examples.push(example);
}

/** Most frequent first; ties by key. */
const ranked = <T extends { count: number }>(map: Map<string, T>) =>
  [...map].sort(([a, x], [b, y]) => y.count - x.count || (a < b ? -1 : a > b ? 1 : 0));

const percent = (part: number, whole: number) => whole ? `${(100 * part / whole).toFixed(1)}%` : "–";
const showPair = (pair: Pick<AlignedPair, "letters" | "sounds">) => `\`${pair.letters}\`=/${pair.sounds.join(" ")}/`;
export const showRoot = (root: AlignedRoot) =>
  `\`${root.spelling}\`: ${root.pairs.map(pair => `${pair.letters}=${pair.sounds.join(" ")}`).join(" · ")}`;
const pairKeyOf = (pair: AlignedPair) => `${pair.letters}\t${soundKey(pair.sounds)}`;
const splitPairKey = (key: string) => {
  const [letters, sounds] = key.split("\t");
  return { letters, sounds: sounds.split(" ") };
};

export const CHECK_SOUNDS = ["k", "s", "ʃ", "i:", "eɪ", "ə", "ɪ", "t", "ɚ", "aɪ"] as const;
export const SAMPLE_STEP = 500;
export const SAMPLE_SIZE = 40;
export const RARE_PAIRS = 30;
export const TOP_GROUPS = 30;

function groupsBySound(aligned: readonly AlignedRoot[]) {
  const bySound = new Map<string, Map<string, Tally>>();
  for (const root of aligned) {
    for (const pair of root.pairs) {
      const key = soundKey(pair.sounds);
      if (!bySound.has(key)) bySound.set(key, new Map());
      tally(bySound.get(key)!, pair.letters, root.spelling);
    }
  }
  return bySound;
}

function checkSection(aligned: readonly AlignedRoot[]): string[] {
  const bySound = groupsBySound(aligned);
  const lines = ["## Checks on the alignment", "", `### The ${TOP_GROUPS} most frequent letter groups for ${CHECK_SOUNDS.length} sounds`, "",
    "Single-sound pairs only. Letter groups that also spell a neighbouring sound are in the open question on spanning groups.", ""];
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
  lines.push("", `### The ${RARE_PAIRS} rarest pairs that occur at least twice`, "", "Rarest first; ties by letters, then sounds.", "",
    "| Pair | Kind | Roots | Examples |", "| --- | --- | ---: | --- |");
  for (const [key, entry] of rare) {
    const pair = splitPairKey(key);
    lines.push(`| ${showPair(pair)} | ${pairKind(pair)} | ${entry.count} | ${entry.examples.join(", ")} |`);
  }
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
  for (const [key, entry] of ranked(missing).slice(0, 25)) lines.push(`- ${showPair(splitPairKey(key))}: ${entry.count} (${entry.examples.join(", ")})`);
  return lines;
}

/** How the brief's example `qu` for /k w/ came out. */
function quSentence(aligned: readonly AlignedRoot[]): string {
  let split = 0;
  let joined = 0;
  for (const { pairs } of aligned) {
    pairs.forEach((pair, index) => {
      if (pair.letters.startsWith("qu") && pair.sounds.length > 1) joined++;
      const next = pairs[index + 1];
      if (pair.letters === "q" && soundKey(pair.sounds) === "k" && next?.letters.startsWith("u") && next.sounds[0] === "w") split++;
    });
  }
  return `\`qu\` for /k w/: ${joined} pairs join it into one group; ${split} times \`q\`=/k/ is followed by a pair that spells /w/ with \`u\`.`;
}

function spanningSection(aligned: readonly AlignedRoot[]): string[] {
  const groups = new Map<string, Tally>();
  let roots = 0;
  let pairs = 0;
  for (const root of aligned) {
    const spanning = root.pairs.filter(pair => pair.sounds.length > 1);
    if (spanning.length) roots++;
    pairs += spanning.length;
    for (const pair of spanning) tally(groups, pairKeyOf(pair), root.spelling);
  }
  const byKind = new Map<PairKind, number>();
  for (const [key, entry] of groups) {
    const kind = pairKind(splitPairKey(key));
    byKind.set(kind, (byKind.get(kind) ?? 0) + entry.count);
  }
  const lines = ["## Open question: letter groups that span sounds", "",
    `${roots} of ${aligned.length} aligned roots (${percent(roots, aligned.length)}) have at least one pair that covers two sounds, ` +
    `${pairs} such pairs in all: ${byKind.get("span") ?? 0} where one letter spells two sounds and ${byKind.get("swap") ?? 0} where two letters spell two sounds in reverse order.`,
    "", quSentence(aligned), "",
    "| Pair | Kind | Roots | Examples |", "| --- | --- | ---: | --- |"];
  for (const [key, entry] of ranked(groups)) {
    const pair = splitPairKey(key);
    lines.push(`| ${showPair(pair)} | ${pairKind(pair)} | ${entry.count} | ${entry.examples.join(", ")} |`);
  }
  return lines;
}

export interface VowelCase { letters: string; previous: string; next: string; fold: number }
const NO_SOUND = "#";
export const CONTEXTS = {
  none: () => "",
  previous: (c: VowelCase) => c.previous,
  next: (c: VowelCase) => c.next,
  both: (c: VowelCase) => `${c.previous}_${c.next}`,
} as const;
type ContextName = keyof typeof CONTEXTS;

/** The most frequent letter group in `counts`; ties go to the first letters in code-unit order. */
function majority(counts: ReadonlyMap<string, number>): [string, number] {
  let best: [string, number] = ["", 0];
  for (const [letters, count] of counts) if (count > best[1] || (count === best[1] && letters < best[0])) best = [letters, count];
  return best;
}

/**
 * The share of cases whose letter group is the most frequent one in its
 * context. In sample, the majority comes from all cases. Held out, each fold's
 * majority comes from the other nine folds, and a context they never saw
 * backs off to their overall majority.
 */
export function majorityShare(cases: readonly VowelCase[], context: (c: VowelCase) => string) {
  const counts = new Map<string, Map<string, number>[]>();
  const add = (key: string, letters: string, fold: number) => {
    let folds = counts.get(key);
    if (!folds) counts.set(key, folds = Array.from({ length: FOLD_COUNT }, () => new Map()));
    folds[fold].set(letters, (folds[fold].get(letters) ?? 0) + 1);
  };
  for (const c of cases) {
    add(context(c), c.letters, c.fold);
    add("\u0000all", c.letters, c.fold);
  }
  const summed = (key: string, heldOut: number) => {
    const total = new Map<string, number>();
    (counts.get(key) ?? []).forEach((fold, index) => {
      if (index !== heldOut) for (const [letters, count] of fold) total.set(letters, (total.get(letters) ?? 0) + count);
    });
    return total;
  };
  let inSample = 0;
  for (const key of counts.keys()) if (key !== "\u0000all") inSample += majority(summed(key, -1))[1];
  let heldOutCorrect = 0;
  const predictions = new Map<string, string>();
  for (const c of cases) {
    const key = `${c.fold}\u0000${context(c)}`;
    let prediction = predictions.get(key);
    if (prediction === undefined) {
      const local = summed(context(c), c.fold);
      prediction = local.size ? majority(local)[0] : majority(summed("\u0000all", c.fold))[0];
      predictions.set(key, prediction);
    }
    if (prediction === c.letters) heldOutCorrect++;
  }
  return { inSample: inSample / cases.length, heldOut: heldOutCorrect / cases.length, contexts: counts.size - 1 };
}

function vowelCases(aligned: readonly AlignedRoot[]) {
  const cases = new Map<string, VowelCase[]>();
  const inSpans = new Map<string, Tally>();
  const stressedSchwa = { total: 0, monosyllables: 0 };
  for (const root of aligned) {
    const sounds = root.pairs.flatMap(pair => pair.sounds);
    let position = 0;
    for (const pair of root.pairs) {
      const start = position;
      position += pair.sounds.length;
      const isUnstressedNucleus = pair.slots[0] === "nucleus" && pair.stress === "unstressed";
      if (pair.sounds.length > 1) {
        if (pair.sounds.includes("ə")) tally(inSpans, pairKeyOf(pair), root.spelling);
        continue;
      }
      if (pair.slots[0] === "nucleus" && pair.sounds[0] === "ə" && pair.stress !== "unstressed") {
        stressedSchwa.total++;
        if (pair.edge === "only") stressedSchwa.monosyllables++;
      }
      if (!isUnstressedNucleus) continue;
      const list = cases.get(pair.sounds[0]) ?? [];
      list.push({ letters: pair.letters, previous: sounds[start - 1] ?? NO_SOUND, next: sounds[position] ?? NO_SOUND, fold: root.fold });
      cases.set(pair.sounds[0], list);
    }
  }
  return { cases, inSpans, stressedSchwa };
}

const MIN_VOWEL_CASES = 100;

function reducedVowelSection(aligned: readonly AlignedRoot[]): string[] {
  const { cases, inSpans, stressedSchwa } = vowelCases(aligned);
  const schwa = cases.get("ə") ?? [];
  const lines = ["## Open question: reduced vowels", "",
    "Cases are single-sound pairs whose sound is the nucleus of an unstressed syllable. " +
    `An /ə/ also sits inside ${[...inSpans.values()].reduce((sum, entry) => sum + entry.count, 0)} pairs that span sounds ` +
    `(${ranked(inSpans).map(([key, entry]) => `${showPair(splitPairKey(key))} ${entry.count}`).join(", ")}), ` +
    `and ${stressedSchwa.total} /ə/ nuclei carry stress, ${stressedSchwa.monosyllables} of them in one-syllable roots. Neither is counted below.`, "",
    `### Letter groups for /ə/`, "", `${schwa.length} cases.`, ""];
  const letterCounts = (list: readonly VowelCase[]) => {
    const map = new Map<string, { count: number }>();
    for (const c of list) map.set(c.letters, { count: (map.get(c.letters)?.count ?? 0) + 1 });
    return ranked(map);
  };
  for (const [letters, { count }] of letterCounts(schwa)) lines.push(`- \`${letters}\`: ${count} (${percent(count, schwa.length)})`);

  lines.push("", "### Other unstressed vowels", "", "| Sound | Cases | Letter groups, most frequent first |", "| --- | ---: | --- |");
  for (const [sound, list] of byKey(cases)) {
    if (sound === "ə") continue;
    lines.push(`| /${sound}/ | ${list.length} | ${letterCounts(list).slice(0, 10).map(([letters, { count }]) => `\`${letters}\` ${percent(count, list.length)}`).join(", ")} |`);
  }

  lines.push("", "### How well the neighbouring sounds predict the letters", "",
    "Share of cases whose letter group is the most frequent one for its context. " +
    "**Held out**: each fold's majorities come from the other nine folds (`foldOf`), and an unseen context backs off to their overall majority. " +
    "**In sample**: majorities from all cases, an upper bound that rises with the number of contexts. " +
    `The neighbours are the sounds just before and after the pair in the root, \`#\` at a word edge. Vowels with at least ${MIN_VOWEL_CASES} cases.`, "",
    "| Sound | Cases | No context | Previous sound | Next sound | Both neighbours (in sample) | Contexts (both) |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |");
  const ordered = [["ə", schwa] as const, ...byKey(cases).filter(([sound]) => sound !== "ə")];
  for (const [sound, list] of ordered) {
    if (list.length < MIN_VOWEL_CASES) continue;
    const share = Object.fromEntries((Object.keys(CONTEXTS) as ContextName[]).map(name => [name, majorityShare(list, CONTEXTS[name])])) as Record<ContextName, ReturnType<typeof majorityShare>>;
    const cell = (name: ContextName) => percent(share[name].heldOut, 1);
    lines.push(`| /${sound}/ | ${list.length} | ${cell("none")} | ${cell("previous")} | ${cell("next")} | ${cell("both")} (${percent(share.both.inSample, 1)}) | ${share.both.contexts} |`);
  }

  const contexts = new Map<string, Map<string, number>>();
  for (const c of schwa) {
    const key = CONTEXTS.both(c);
    const map = contexts.get(key) ?? new Map<string, number>();
    map.set(c.letters, (map.get(c.letters) ?? 0) + 1);
    contexts.set(key, map);
  }
  const rows = [...contexts].map(([key, map]) => ({ key, map, count: [...map.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.count - a.count || (a.key < b.key ? -1 : 1)).slice(0, 25);
  lines.push("", "### /ə/ in its 25 most frequent contexts", "", "| Previous _ next | Cases | Most frequent letter group | Its share | Next two |", "| --- | ---: | --- | ---: | --- |");
  for (const { key, map, count } of rows) {
    const [first, ...rest] = ranked(new Map([...map].map(([letters, n]): [string, { count: number }] => [letters, { count: n }])));
    lines.push(`| ${key.replace("_", " _ ")} | ${count} | \`${first[0]}\` | ${percent(first[1].count, count)} | ${rest.slice(0, 2).map(([letters, { count: n }]) => `\`${letters}\` ${percent(n, count)}`).join(", ")} |`);
  }
  return lines;
}

export interface AlignmentReportInput {
  preamble: readonly string[];
  model: AlignmentModel;
  population: number;
  aligned: readonly AlignedRoot[];
  unaligned: readonly Unaligned[];
  /** Roots with no alignment at all if each limit were one lower. */
  tighterLimits: { maxLetters: readonly string[]; maxSounds: readonly string[] };
  /** `sound\tletters` pairs the hand-set inventory lists, used only as a check. */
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
    `- **Final shares.** group ${model.shares.group.toFixed(5)}, span ${model.shares.span.toFixed(5)}; a swap takes group².`,
    `- **Pairs.** ${pairTotal}: ${kinds.get("group") ?? 0} group, ${kinds.get("span") ?? 0} span, ${kinds.get("swap") ?? 0} swap.`,
    "", "| Stage | Iteration | Log-likelihood | Roots with no alignment |", "| ---: | ---: | ---: | ---: |",
    ...model.trace.map(({ stage, iteration, logLikelihood, unaligned: none }) => `| ${stage} | ${iteration} | ${logLikelihood.toFixed(1)} | ${none} |`),
    "", "## Coverage", "",
    `${aligned.length} of ${population} audited roots aligned (${percent(aligned.length, population)}). ${unaligned.length} did not:`, "",
    ...unaligned.map(({ spelling, reason }) => `- \`${spelling}\`: ${reason}.`),
    "", ...checkSection(aligned), "", ...inventorySection(aligned, input.inventory),
    "", ...spanningSection(aligned), "", ...reducedVowelSection(aligned),
  ];
  return lines.join("\n") + "\n";
}

/** One JSON record per line, in population order. */
export const formatAlignedCorpus = (aligned: readonly AlignedRoot[]) => aligned.map(root => JSON.stringify(root)).join("\n") + "\n";
