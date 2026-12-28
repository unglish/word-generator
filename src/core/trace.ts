import type { StressRule } from "../config/language.js";
import type { BaseSpellingTrace } from "./base-spelling.js";
import type { AttemptScore } from "./length-semantics.js";
import type { MorphologyRealizationTrace } from "./morphology/realization.js";
import type { Phoneme, Syllable, SyllableShapePlan } from "../types.js";

/** Lengths at the root scoring stage, before affix attachment. */
export interface AttemptLengths {
  syllables: number;
  phonemes: number;
  letters: number;
}

/** Lengths of a root attempt rejected on its phoneme count before it was spelled. */
export type PrunedAttemptLengths = Omit<AttemptLengths, "letters">;

export interface SelectionTrace {
  status: "accepted" | "fallback";
  acceptedBy: "exact" | null;
  attemptsExecuted: number;
  selectedAttempt: number;
  rejectedAttempts: number;
  rejectionReasons: { phonemeTarget: number };
  criteria: { maxAttempts: number };
  selected: AttemptLengths & { score: AttemptScore };
  proposedLengths: Array<AttemptLengths & { count: number }>;
  prunedLengths: Array<PrunedAttemptLengths & { count: number }>;
}

export interface SyllableSnapshot {
  onset: string[];
  nucleus: string[];
  coda: string[];
  stress?: Syllable["stress"];
  reducedNuclei?: number[];
  aspirated?: { segment: "onset" | "nucleus" | "coda"; index: number }[];
}

export interface StageSnapshot {
  name: string;
  before: SyllableSnapshot[];
  after: SyllableSnapshot[];
}

export interface GraphemeTrace {
  index: number;
  phoneme: string;
  position: string;
  syllableIndex: number;
  candidates: string[];
  afterCondition: string[];
  afterPosition: string[];
  weights: [string, number][];
  roll: number;
  selected: string;
  emitted: string;
  doubled: boolean;
}

export interface NucleusReplacementTrace {
  domain: "lexical-root";
  syllableIndex: number;
  nucleusIndex: number;
  coda: string[];
  edges: { initial: boolean; final: boolean };
  weighting: "nucleus-only" | "nucleus-times-word-position" | "configured-boundary";
  eligibleCandidateEntries: number;
  positivePairExclusions: number;
  /** Legal vowels skipped because the dictionary never has them before the whole retained coda. */
  unattestedRimeExclusions?: number;
  totalWeight: number;
}

export interface RepairTrace {
  rule: string;
  before: string;
  after: string;
  detail?: string;
  nucleusReplacement?: NucleusReplacementTrace;
}

export interface MorphologyTrace {
  template: string;
  prefix?: string;
  suffix?: string;
  /** The suffix after `suffix`, as in *paint-er-s*. */
  secondSuffix?: string;
  /** Zero-based root positions that required a new sound search after stress moved. */
  stressRedraws?: number[];
  /** Roots drawn again, in a language with vowel harmony, because an affix's stress had no legal vowel. */
  harmonyRedraws?: number;
  syllableReduction: number;
  alternations?: MorphophonemicAlternationTrace[];
  /** Suffixes whose vowels changed to match the root. */
  vowelHarmony?: { suffix: string; before: string[]; after: string[] }[];
  realization?: MorphologyRealizationTrace;
  hostRedraws?: HostRedrawTrace[];
  inflection?: InflectionTrace;
  suffixChoice?: SuffixChoiceTrace;
}

export interface InflectionTrace {
  planned: string;
  selected: string;
  contexts: string[];
  calibration?: { context: string; multiplier: number };
  prior: number;
  fitted: number;
  transfer?: { context: string; from: string; to: string; probability: number; groupSwitch: number };
  switchProbability: number;
  roll: number;
}

/** How a root's length and ending changed the suffix. Shares are among the suffixes the root can host. */
export interface SuffixChoiceTrace {
  planned: string;
  selected: string;
  contexts: string[];
  /** The planned suffix's share before and after fitting it to the root. */
  before: number;
  after: number;
  /** Keep the planned suffix when `roll` is below this. */
  keep: number;
  roll: number;
}

export interface HostRedrawTrace {
  boundary: "prefix-root" | "root-suffix";
  planned: string;
  selected: string;
  compatibleCount: number;
  outcome: "redrawn" | "fallback";
}

export interface MorphophonemicAlternationTrace {
  rule: string;
  affix: string;
  boundary: "prefix-root" | "root-suffix";
  soundBefore?: string;
  soundAfter?: string;
  writtenBefore?: string;
  writtenAfter?: string;
}

export interface BoundaryDropTrace {
  event: "boundaryDrop";
  dropped: string;
  beforeOnset: string;
  equalSonority: number;
  probability: number;
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

export interface RisingCodaBoundaryDropTrace {
  event: "risingCodaBoundaryDrop";
  dropped: string;
  preDropCoda: string[];
  remainingCoda: string[];
  onset: string[];
  probability: number;
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

export interface SspBoundaryDropTrace {
  event: "sspBoundaryDrop";
  dropped: string;
  preDropCoda: string[];
  remainingCoda: string[];
  onset: string[];
  violation: "rule1" | "rule2" | "rule3" | "multi";
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

export interface JunctionBoundaryDropTrace {
  event: "junctionBoundaryDrop";
  probability?: number;
  dropped: string;
  preDropCoda: string[];
  remainingCoda: string[];
  onset: string[];
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

export interface OnsetNeighborRedrawTrace {
  event: "onsetNeighborRedraw";
  syllableIndex: number;
  previousPhoneBefore: string;
  previousPhoneAfter: string;
  onsetBefore: string[];
  onsetAfter: string[];
}

/** A long root's last vowel but one and last syllable, drawn as one piece. */
export interface RootEndingTrace {
  event: "rootEnding";
  syllableIndex: number;
  /** `vowel/coda/onset/vowel/coda`, as in the engine's `rootEndings` table. */
  ending: string;
}

export type CodaExtensionRejectionReason =
  | "excluded" | "repetition" | "position" | "banned-coda" | "nucleus-coda" | "nucleus-onset" | "onset-rime"
  | "cluster-weight" | "attestation" | "sonority" | "pattern"
  | "length" | "voicing" | "place" | "word-final";

export interface VowelHiatusFallbackTrace {
  event: "vowelHiatusFallback";
  inserted: string;
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

export interface VowelHiatusKeptTrace {
  event: "vowelHiatusKept";
  leftNucleus: string[];
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

export interface MorphPrefixHiatusFallbackTrace {
  event: "morphPrefixHiatusFallback";
  inserted: string;
  syllableIndex: number;
}

export interface MorphSuffixHiatusFallbackTrace {
  event: "morphSuffixHiatusFallback";
  inserted: string;
  syllableIndex: number;
}

export interface MorphHiatusDecisionTrace {
  event: "morphHiatusDecision";
  boundary: "prefix-root" | "root-suffix";
  leftSyllableIndex: number;
  rightSyllableIndex: number;
  leftNucleus: string[];
  rightNucleus: string[];
  fallbackEnabled: boolean;
  outcome: "preserved" | "inserted" | "no-bridge-candidate";
  inserted?: string;
}

export type AspirationTargetSegment = "onset" | "nucleus" | "coda";

export interface AspirationDecisionEvaluatedTrace {
  event: "aspirationDecision";
  evaluated: true;
  syllableIndex: number;
  ruleId: string | "fallback";
  probability: number;
  roll: number;
  eligible: true;
  applied: boolean;
  targetSegment: AspirationTargetSegment;
  targetIndex: number;
  targetPhoneme: string;
}

export interface AspirationDecisionSkippedTrace {
  event: "aspirationDecision";
  evaluated: false;
  syllableIndex: number;
  ruleId: string | "fallback" | null;
  probability: number | null;
  roll: number | null;
  eligible: boolean;
  applied: false;
  targetSegment: AspirationTargetSegment | null;
  targetIndex: number | null;
  targetPhoneme: string | null;
}

export type AspirationDecisionTrace =
  | AspirationDecisionEvaluatedTrace
  | AspirationDecisionSkippedTrace;

export type StructuralTrace =
  | BoundaryDropTrace
  | RisingCodaBoundaryDropTrace
  | SspBoundaryDropTrace
  | JunctionBoundaryDropTrace
  | OnsetNeighborRedrawTrace
  | RootEndingTrace
  | VowelHiatusFallbackTrace
  | VowelHiatusKeptTrace
  | MorphPrefixHiatusFallbackTrace
  | MorphSuffixHiatusFallbackTrace
  | MorphHiatusDecisionTrace
  | AspirationDecisionTrace;

export interface RandomStreamTrace {
  scheme: string;
  key: string;
}

export interface FittedStressTrace {
  pattern: string;
  probability: number;
  planned?: true;
}

export interface WordTrace {
  random?: RandomStreamTrace;
  engine?: string;
  writer?: string;
  baseSpelling?: BaseSpellingTrace;
  fittedStress?: FittedStressTrace;
  /** Fixed root rule before any stress changes from affixes. */
  stressRule?: StressRule;
  syllableCount: number;
  targetPhonemeCount?: number;
  syllablePlans?: SyllableShapePlan[];
  attempts: number;
  selection?: SelectionTrace;
  morphology?: MorphologyTrace;
  structural: StructuralTrace[];
  stages: StageSnapshot[];
  graphemeSelections: GraphemeTrace[];
  repairs: RepairTrace[];
  summary: { totalDecisions: number; repairCount: number; morphologyApplied: boolean };
}

function snapshotSoundList(phones: Phoneme[]): string[] {
  const len = phones.length;
  const sounds = new Array<string>(len);
  for (let i = 0; i < len; i++) sounds[i] = phones[i].sound;
  return sounds;
}

function snapshotSyllables(syllables: Syllable[]): SyllableSnapshot[] {
  const len = syllables.length;
  const out = new Array<SyllableSnapshot>(len);
  for (let si = 0; si < len; si++) {
    const s = syllables[si];
    let reducedNuclei: number[] | undefined;
    for (let i = 0; i < s.nucleus.length; i++) {
      if (s.nucleus[i].reduced) {
        if (!reducedNuclei) reducedNuclei = [];
        reducedNuclei.push(i);
      }
    }
    let aspirated: SyllableSnapshot["aspirated"];
    for (const segment of ["onset", "nucleus", "coda"] as const) {
      for (let i = 0; i < s[segment].length; i++) {
        if (s[segment][i].aspirated) (aspirated ??= []).push({ segment, index: i });
      }
    }
    const snap: SyllableSnapshot = {
      onset: snapshotSoundList(s.onset),
      nucleus: snapshotSoundList(s.nucleus),
      coda: snapshotSoundList(s.coda),
      stress: s.stress,
    };
    if (reducedNuclei) snap.reducedNuclei = reducedNuclei;
    if (aspirated) snap.aspirated = aspirated;
    out[si] = snap;
  }
  return out;
}

export interface StageSubject {
  syllables: Syllable[];
}

export function traceStage<T>(trace: TraceCollector | undefined, name: string, word: StageSubject, run: () => T): T {
  return trace ? trace.stage(name, word, run) : run();
}

export class TraceCollector {
  stressRule?: StressRule;
  baseSpelling?: BaseSpellingTrace;
  fittedStress?: FittedStressTrace;
  stages: StageSnapshot[] = [];
  graphemeSelections: GraphemeTrace[] = [];
  repairs: RepairTrace[] = [];
  structural: StructuralTrace[] = [];
  morphologyTrace?: MorphologyTrace;
  random?: RandomStreamTrace;
  engine?: string;
  writer?: string;
  syllableCount = 0;
  targetPhonemeCount?: number;
  syllablePlans?: SyllableShapePlan[];
  attempts = 0;
  selection?: SelectionTrace;

  stage<T>(name: string, word: StageSubject, run: () => T): T {
    const before = snapshotSyllables(word.syllables);
    const result = run();
    this.stages.push({ name, before, after: snapshotSyllables(word.syllables) });
    return result;
  }

  recordGraphemeSelection(entry: GraphemeTrace): void {
    this.graphemeSelections.push(entry);
  }

  recordStructural(entry: StructuralTrace): void {
    this.structural.push(entry);
  }

  recordRepair(rule: string, before: string, after: string, detail?: string, nucleusReplacement?: NucleusReplacementTrace): void {
    if (before !== after) {
      const repair: RepairTrace = { rule, before, after, detail };
      if (nucleusReplacement) {
        repair.nucleusReplacement = {
          ...nucleusReplacement,
          coda: [...nucleusReplacement.coda],
          edges: { ...nucleusReplacement.edges },
        };
      }
      this.repairs.push(repair);
    }
  }

  toTrace(morphApplied: boolean): WordTrace {
    return {
      ...(this.random ? { random: this.random } : {}),
      ...(this.engine ? { engine: this.engine } : {}),
      ...(this.writer ? { writer: this.writer } : {}),
      syllableCount: this.syllableCount,
      targetPhonemeCount: this.targetPhonemeCount,
      syllablePlans: this.syllablePlans,
      attempts: this.selection ? this.selection.attemptsExecuted - 1 : this.attempts,
      selection: this.selection,
      morphology: this.morphologyTrace,
      structural: this.structural,
      stages: this.stages,
      graphemeSelections: this.graphemeSelections,
      repairs: this.repairs,
      baseSpelling: this.baseSpelling,
      ...(this.fittedStress ? { fittedStress: this.fittedStress } : {}),
      ...(this.stressRule ? { stressRule: this.stressRule } : {}),
      summary: {
        totalDecisions: this.graphemeSelections.length,
        repairCount: this.repairs.length,
        morphologyApplied: morphApplied,
      },
    };
  }
}
