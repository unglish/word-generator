/** The roots with their sounds lined up with their letters, which the writer and stress tables are counted from. */
import { sha256 } from "../review/wordlikeness/model.js";
import { foldOf } from "./folds.js";
import type { CorpusRoot, Stress } from "./roots.js";
import { fitAligner, type AlignmentSound, type Pair, type StressLevel } from "./writer-alignment.js";

type Edge = "only" | "initial" | "medial" | "final";

/** One sound of an aligned pair: the dictionary token behind it and where it sits in the root. */
export interface AlignedSound extends AlignmentSound {
  token: string;
  edge: Edge;
}
/** `letters` spell `sounds`. The two sounds of a pair may sit in different syllables. */
export type AlignedPair = Pair<AlignedSound>;
/** One line of `aligned.jsonl`. */
export interface AlignedRoot {
  spelling: string;
  fold: number;
  pairs: AlignedPair[];
}

export const STRESS_LEVELS: Record<Stress, StressLevel> = { 0: "unstressed", 1: "primary", 2: "secondary" };
const SLOTS = ["onset", "nucleus", "coda"] as const;

const edgeOf = (syllable: number, count: number): Edge =>
  count === 1 ? "only" : syllable === 0 ? "initial" : syllable === count - 1 ? "final" : "medial";

/** The aligner's input for one root. A one-syllable root has primary stress, as every generated one does. */
export function spelledSounds({ spelling, syllables }: CorpusRoot): AlignedPair {
  const sounds = syllables.flatMap(({ onset, nucleus, coda, stress }, syllable) => {
    const slots = { onset, nucleus: [nucleus], coda };
    return SLOTS.flatMap(slot => slots[slot].map(({ sound, token }): AlignedSound => ({
      sound, token, syllable, slot,
      stress: syllables.length === 1 ? "primary" : STRESS_LEVELS[stress], edge: edgeOf(syllable, syllables.length),
    })));
  });
  return { letters: spelling, sounds };
}

/** Fit the aligner on the roots and align each of them with it. */
export function alignRoots(roots: readonly CorpusRoot[]) {
  const inputs = roots.map(spelledSounds);
  const aligner = fitAligner(inputs);
  const aligned: AlignedRoot[] = [];
  const unaligned: string[] = [];
  for (const input of inputs) {
    const pairs = aligner.align(input);
    if (pairs) aligned.push({ spelling: input.letters, fold: foldOf(input.letters), pairs });
    else unaligned.push(input.letters);
  }
  return { aligner, aligned, unaligned };
}

/** One line of JSON per root, in the order of the roots. */
export const formatAlignedCorpus = (aligned: readonly AlignedRoot[]): string =>
  aligned.map(root => JSON.stringify(root)).join("\n") + "\n";

/** Names the aligned corpus a table was counted from. */
export const alignedDigest = (aligned: readonly AlignedRoot[]): string => sha256(formatAlignedCorpus(aligned));
