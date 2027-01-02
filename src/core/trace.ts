/** What `trace: true` records while a word is made. Recording never changes the word. */
import type { FixedStressRule } from "../config/language.js";
import { SEGMENTS, type MorphologyTemplate, type Phoneme, type Segment, type Syllable } from "../types.js";
import type { SyllableShapePlan } from "./shape-planner.js";

export interface RootSize {
  readonly syllables: number;
  readonly phonemes: number;
}

/** How the search for a root with the planned number of sounds went. */
export interface SelectionTrace {
  /** Whether a root hit the target. Otherwise the first of the nearest was kept. */
  readonly accepted: boolean;
  readonly selectedAttempt: number;
  /** The size of each root that was drawn, in order. */
  readonly sizes: readonly RootSize[];
}

export interface SyllableSnapshot extends Record<Segment, string[]> {
  stress: Syllable["stress"];
  reducedNuclei?: number[];
  aspirated?: { segment: Segment; index: number }[];
}

export interface StageSnapshot {
  name: string;
  before: SyllableSnapshot[];
  after: SyllableSnapshot[];
}

/** One letter group and the sound it spells. A group that spells two sounds leaves the second with no letters. */
export interface GraphemeTrace {
  index: number;
  phoneme: string;
  position: Segment;
  syllableIndex: number;
  weights: readonly (readonly [letters: string, weight: number])[];
  roll: number;
  emitted: string;
}

export interface RepairTrace {
  rule: string;
  before: string;
  after: string;
  detail: string;
}

export interface HostRedrawTrace {
  planned: string;
  selected: string;
  /** How many affixes the root could host. With none, the planned one stays. */
  compatibleCount: number;
}

/** How a root's length and ending changed the suffix. Shares are among the suffixes the root can host. */
export interface SuffixChoiceTrace {
  planned: string;
  selected: string;
  contexts: readonly string[];
  /** The planned suffix's share before and after fitting it to the root. */
  before: number;
  after: number;
}

export interface MorphologyTrace {
  template: MorphologyTemplate;
  prefix?: string;
  suffix?: string;
  /** The suffix after `suffix`, as in *paint-er-s*. */
  secondSuffix?: string;
  hostRedraws?: HostRedrawTrace[];
  suffixChoice?: SuffixChoiceTrace;
  /** Roots drawn again because an affix's stress had no legal vowel. */
  stressRedraws?: number;
  /** The finished spelling, part by part. */
  parts?: WrittenPart[];
}

export interface WrittenPart {
  role: "prefix" | "root" | "suffix";
  text: string;
}

export type StructuralTrace =
  | {
    event: "boundaryDrop";
    reason: "equal-sonority" | "rising-coda" | "illegal-join" | "medial-coda";
    dropped: string;
    coda: string;
    onset: string;
    rightSyllableIndex: number;
  }
  | { event: "onsetNeighborRedraw"; before: string; after: string; syllableIndex: number }
  /** A long root's last vowel but one and last syllable, drawn as one piece. */
  | { event: "rootEnding"; ending: string; syllableIndex: number }
  | { event: "vowelHiatusFallback"; inserted: string; rightSyllableIndex: number }
  | { event: "aspirationDecision"; rule: string; phoneme: string; probability: number; applied: boolean; syllableIndex: number };

export interface WordTrace {
  random?: { scheme: string; key: string };
  engine?: string;
  writer?: string;
  syllableCount: number;
  targetPhonemeCount: number;
  syllablePlans: readonly SyllableShapePlan[];
  selection?: SelectionTrace;
  /** The fixed or drawn stress of the root, before affixes change it. */
  stress?: { rule: FixedStressRule } | { pattern: string; probability: number };
  morphology?: MorphologyTrace;
  structural: StructuralTrace[];
  stages: StageSnapshot[];
  graphemeSelections: GraphemeTrace[];
  repairs: RepairTrace[];
}

const soundList = (phonemes: readonly Phoneme[]) => phonemes.map(({ sound }) => sound);

function snapshot(syllable: Syllable): SyllableSnapshot {
  const reducedNuclei = syllable.nucleus.flatMap(({ reduced }, index) => reduced ? [index] : []);
  const aspirated = SEGMENTS.flatMap((segment) =>
    syllable[segment].flatMap((phoneme, index) => phoneme.aspirated ? [{ segment, index }] : []));
  return {
    onset: soundList(syllable.onset),
    nucleus: soundList(syllable.nucleus),
    coda: soundList(syllable.coda),
    stress: syllable.stress,
    ...(reducedNuclei.length && { reducedNuclei }),
    ...(aspirated.length && { aspirated }),
  };
}

/** Run one stage, and record the syllables before and after it. */
export function traceStage<T>(trace: WordTrace | undefined, name: string, word: { syllables: readonly Syllable[] }, run: () => T): T {
  if (!trace) return run();
  const before = word.syllables.map(snapshot);
  const result = run();
  trace.stages.push({ name, before, after: word.syllables.map(snapshot) });
  return result;
}

export function recordRepair(trace: WordTrace | undefined, rule: string, before: string, after: string, detail: string): void {
  if (before !== after) trace?.repairs.push({ rule, before, after, detail });
}
