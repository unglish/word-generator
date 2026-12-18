import type { SpellingBudgetOutcome } from "./spelling-coverage-types.js";
import type { BaseSpellingTrace } from "./base-spelling.js";
import type { Syllable, SyllableShapePlan } from "../types.js";
import type { InterludePlan } from "./root-engine.js";
import type { AcceptanceCriteria, AttemptScore } from "./length-semantics.js";
import type { MorphologyRealizationTrace } from "./morphology/realization.js";
import type { StressWeightTrace } from "./syllable-weight.js";

/** Lengths at the root scoring stage, before late spelling edits and affix attachment. */
export interface AttemptLengths {
  syllables: number;
  phonemes: number;
  letters: number;
}

/** Lengths of a root attempt rejected on its phoneme count before it was spelled. */
export type PrunedAttemptLengths = Omit<AttemptLengths, "letters">;

export interface SelectionTrace {
  status: "accepted" | "fallback";
  /** null means no attempt met an acceptance criterion. */
  acceptedBy: "exact" | "relaxed" | null;
  attemptsExecuted: number;
  /** Zero-based index of the returned attempt, which may precede the final attempt. */
  selectedAttempt: number;
  /** Includes the selected attempt when it was returned as a fallback. */
  rejectedAttempts: number;
  /** Counts failures against the global criteria on rejected attempts; reasons can overlap. */
  rejectionReasons: { phonemeTarget: number; letterLength: number; warmup: number };
  /** Search-wide retry limit and global acceptance thresholds. */
  criteria: AcceptanceCriteria & { maxAttempts: number };
  /** Zero-based opening index when the schedule accepted the selected root. */
  scheduledRelaxedAfter?: number;
  selected: AttemptLengths & { score: AttemptScore };
  /**
   * Compact distribution of spelled root proposals; no rejected spelling or Word
   * payloads are retained. Together with `prunedLengths` it covers every attempt.
   */
  proposedLengths: Array<AttemptLengths & { count: number }>;
  /**
   * Root attempts rejected on their phoneme count without being spelled: they
   * missed the phoneme target and could not beat the best attempt so far. They
   * count toward `rejectedAttempts` and `rejectionReasons.phonemeTarget` only.
   */
  prunedLengths: Array<PrunedAttemptLengths & { count: number }>;
}

export interface SyllableSnapshot {
  onset: string[];
  nucleus: string[];
  coda: string[];
  stress?: Syllable["stress"];
  /** Nucleus indices reduced during surface realization. */
  reducedNuclei?: number[];
  /** Segment coordinates aspirated during surface realization. */
  aspirated?: { segment: "onset" | "nucleus" | "coda"; index: number }[];
}

export interface StageSnapshot {
  name: string;
  before: SyllableSnapshot[];
  after: SyllableSnapshot[];
}

export interface DoublingTrace {
  /** Whether doubling was attempted. */
  attempted: boolean;
  /** Why doubling was skipped (if it was). */
  reason?: string;
  /** Final probability used for the doubling roll. */
  probability?: number;
  /** The doubled form that was produced. */
  result?: string;
}

export interface GraphemeTrace {
  /** Stable grapheme-decision index in flattened phoneme order. */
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
  /** Grapheme form emitted before later orthographic repairs. */
  emitted: string;
  doubled: boolean;
  /** Selection diagnostics added by the legal-weight writer. Missing means legacy/unobserved. */
  selection?: {
    version: 1;
    positionScope: "segment" | "syllable";
    segmentPosition: "initial" | "medial" | "final" | "isolated";
    syllablePosition: "initial" | "medial" | "final" | "isolated";
    ordinaryCandidates: number;
    afterCondition: number;
    afterPosition: number;
    positiveCandidates: number;
    fallback?: "no-conditioned-candidates" | "no-positional-candidates" | "no-positive-weights";
    preferenceRelaxed?: "doubling-quota" | "never-double-after";
  };
  /** Detailed doubling decision (only present when tracing). */
  doubling?: DoublingTrace;
  /**
   * Set when a spelling-budget certificate replaced this unit; `selected` and
   * `emitted` keep the original choice. Absent when the unit was not respelled.
   */
  respelled?: GraphemeRespelling;
  /**
   * Set when a letter rule respelled this unit after selection because of
   * its written neighbours (for example hard `c` → `k`, ordinary medial
   * doubling, or `medialClosureSpelling` changing `ch` to `tch`).
   */
  letterRespelled?: GraphemeLetterRespelling;
}

/** A respelling of one selection by a written letter rule. */
export interface GraphemeLetterRespelling {
  /** Replacement letters. Later word rules may still edit them. */
  form: string;
  /** Trace rule name, as in `repairs` and `baseSpelling.edits` (`hardLetter:hard-c`). */
  rule: string;
}

/** The whole-unit replacement a spelling-coverage certificate made for one selection. */
export interface GraphemeRespelling {
  /** Replacement written form, after doubling. Later word rules may still edit it. */
  form: string;
  /** Index into `trace.baseSpelling.certificates`. */
  certificateId: number;
}

/** A changed nucleus selected during lexical-root stress or edge repair. */
export interface NucleusReplacementTrace {
  domain: "lexical-root";
  syllableIndex: number;
  nucleusIndex: number;
  /** Retained coda at selection time, before later surface/affix processing. */
  coda: string[];
  edges: { initial: boolean; final: boolean };
  weighting: "nucleus-only" | "nucleus-times-word-position" | "configured-boundary";
  eligibleCandidateEntries: number;
  /** Finite positive candidates removed only by configured nucleus/coda pairs (including following-onset rules). */
  positivePairExclusions: number;
  totalWeight: number;
}

export interface RepairTrace {
  /** Which repair function fired. */
  rule: string;
  /** What was there before the repair. */
  before: string;
  /** What it became after the repair. */
  after: string;
  /** Optional detail (e.g. which phoneme was dropped, why). */
  detail?: string;
  nucleusReplacement?: NucleusReplacementTrace;
}

export interface MorphologyTrace {
  template: string;
  /** Planned prefix spelling, before allomorph selection. */
  prefix?: string;
  /** Planned suffix spelling, before allomorph selection. */
  suffix?: string;
  /** Legacy baseline affix syllable count; not a deduction from the root.
   * Selected allomorph counts are in realization, and may differ. */
  syllableReduction: number;
  alternations?: MorphophonemicAlternationTrace[];
  /** Selected forms and written parts; absent in historical traces. */
  realization?: MorphologyRealizationTrace;
  /** Affixes redrawn because the root failed the planned affix's `hostCondition`. */
  hostRedraws?: HostRedrawTrace[];
  /** Optional choice among compatible inflections before boundary repairs. */
  inflection?: InflectionTrace;
}

export interface InflectionTrace {
  planned: string;
  selected: string;
  /** Contexts with evidence, from broadest to most specific. */
  contexts: string[];
  /** The single multiplier applied to the smoothed odds, when calibrated. */
  calibration?: { context: string; multiplier: number };
  /** Probability of the target group within the competing inflections. */
  prior: number;
  fitted: number;
  /** Fraction redirected within the target group and the original group-switch threshold. */
  transfer?: { context: string; from: string; to: string; probability: number; groupSwitch: number };
  /** Conditional chance of moving this particular planned suffix. */
  switchProbability: number;
  roll: number;
}

/** One affix whose `hostCondition` the root's boundary syllable failed. */
export interface HostRedrawTrace {
  boundary: "prefix-root" | "root-suffix";
  /** Spelling of the affix the word plan drew. */
  planned: string;
  /** Spelling of the affix attached instead (the planned one on fallback). */
  selected: string;
  /** Positive-weight candidates after host matching and group preference. */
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
  /** Set for a configured medial coda drop. */
  probability?: number;
  dropped: string;
  preDropCoda: string[];
  remainingCoda: string[];
  onset: string[];
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

/** Fitted joint engines: onset redrawn after adjustBoundary changed the neighbour. */
export interface OnsetNeighborRedrawTrace {
  event: "onsetNeighborRedraw";
  syllableIndex: number;
  previousPhoneBefore: string;
  previousPhoneAfter: string;
  onsetBefore: string[];
  onsetAfter: string[];
}

/** vowel-neighbor: reserved across-boundary next sound applied or dropped. */
export interface VowelNeighborReservationTrace {
  event: "vowelNeighborReservation";
  syllableIndex: number;
  kind: "onset" | "nucleus";
  sound: string;
  reason:
    | "applied"
    | "dropped-shape-onset"
    | "dropped-onset-lead"
    | "replaced-hiatus-bridge";
  /** Shape-plan onset length when the reservation was resolved. */
  plannedOnsetLength?: number;
  /**
   * Actual onset length after resolve. Present when the planned length was
   * unavailable for the reserved lead and a shorter (or longer) cluster was
   * kept so reviewers can see the fallback.
   */
  onsetLength?: number;
}

export interface FinalSTrace {
  event: "finalS";
  probability: number;
  clusterWeightApplied?: boolean;
  clusterWeight?: number;
  syllableIndex: number;
}

export interface NasalStopExtensionTrace {
  event: "nasalStopExtension";
  nasal: string;
  appendedStop: string;
  probability: number;
  syllableIndex: number;
}

export type CodaExtensionRejectionReason =
  | "excluded" | "repetition" | "position" | "banned-coda" | "nucleus-coda" | "nucleus-onset" | "onset-rime"
  | "cluster-weight" | "attestation" | "sonority" | "pattern"
  | "length" | "voicing" | "place" | "word-final";

export interface CodaExtensionRejectedTrace {
  event: "codaExtensionRejected";
  extension: "finalS" | "nasalStopExtension";
  candidate: string;
  coda: string[];
  reason: CodaExtensionRejectionReason;
  syllableIndex: number;
}

export interface VowelHiatusFallbackTrace {
  event: "vowelHiatusFallback";
  inserted: string;
  leftSyllableIndex: number;
  rightSyllableIndex: number;
}

/** No fallback bridge survives the root repairs at this boundary, so the root keeps its hiatus. */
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
  /** Assembled-word coordinates, recorded before final stress repair and pronunciation; later vowel reduction or stress repair may change these nuclei. */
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
  | VowelNeighborReservationTrace
  | FinalSTrace
  | NasalStopExtensionTrace
  | CodaExtensionRejectedTrace
  | VowelHiatusFallbackTrace
  | VowelHiatusKeptTrace
  | MorphPrefixHiatusFallbackTrace
  | MorphSuffixHiatusFallbackTrace
  | MorphHiatusDecisionTrace
  | AspirationDecisionTrace;

export interface TraceLink {
  kind: "graphemeSelection" | "repair" | "structural";
  index: number;
  label: string;
}

export interface OrthographyCharOwner {
  index: number;
  char: string;
  unitId: number;
  graphemeSelectionIndex: number;
}

export interface OrthographyUnitTrace {
  id: number;
  graphemeSelectionIndex: number;
  phoneme: string;
  position: string;
  syllableIndex: number;
  selected: string;
  emitted: string;
  present: boolean;
  start: number | null;
  end: number | null;
  links?: TraceLink[];
}

/** Coordinates and provenance of the lexical material passed to the writer. */
export interface OrthographySource {
  kind: "lexical-root";
  /** Offset into the assembled word; unit syllable indices remain root-relative. */
  wordSyllableStart: number;
}

export interface OrthographyTrace {
  /** Legacy edit-distance ownership, not certified sound-to-letter alignment. */
  alignment?: "inferred";
  source?: OrthographySource;
  /** Final written form after all orthographic repair stages. */
  surface: string;
  /** Per-character ownership in the final written form. */
  chars: OrthographyCharOwner[];
  /** Grapheme-level aligned units. */
  graphemeUnits: OrthographyUnitTrace[];
  /** Optional phoneme-level aligned units for custom UIs. */
  phonemeUnits?: OrthographyUnitTrace[];
}

/** How this word's random streams were derived; see `docs/stage-random-streams.md`. */
export interface RandomStreamTrace {
  /** Derivation version, such as `stage-streams/1`. */
  scheme: string;
  /**
   * The word's stream key as 16 hex digits, `hi` then `lo`. A `rand` that
   * returns `hi / 2**32` and then `lo / 2**32` regenerates the word, with the
   * same config, options and package version.
   */
  key: string;
}

export interface DerivedBoundaries {
  /** Full sound sequence drawn before stress and structural repairs. */
  sounds: string[];
  /** Number of consonants kept on the left at each medial division. */
  codaLengths: number[];
}

/**
 * The one draw that set a root's stress from a fitted table, before nucleus
 * repair: the pattern drawn (`P`, `S` or `U` per syllable) and the probability
 * the draw gave it among every pattern of the root's length.
 */
export interface FittedStressTrace {
  pattern: string;
  probability: number;
  /**
   * True when the engine drew the pattern from the root's shape plan before
   * any sound, and `probability` is that draw's. Absent when the stress stage
   * drew it from the sounds.
   */
  planned?: true;
}

export interface WordTrace {
  /** Absent in historical traces. */
  random?: RandomStreamTrace;
  /** Root engine id that built this word's lexical form. Absent in historical traces. */
  engine?: string;
  /** Writer id that spelled this word's root. Absent in historical traces. */
  writer?: string;
  /** Exact base edit provenance, separate from legacy inferred ownership. */
  baseSpelling?: BaseSpellingTrace;
  /** Weight input and decisions before root nucleus repair/reduction. Absent in historical traces. */
  stressWeight?: StressWeightTrace;
  /** The root's fitted stress draw. Absent for a one-syllable root and under rule-based stress. */
  fittedStress?: FittedStressTrace;
  spellingBudgets?: SpellingBudgetOutcome[];
  /** Target syllable count chosen for the root, excluding affixes. */
  syllableCount: number;
  /** Target phoneme count for the generated root before morphology. */
  targetPhonemeCount?: number;
  /** Planned onset/coda counts for each generated root syllable. */
  syllablePlans?: SyllableShapePlan[];
  /** Shape requested by a sound-first engine, with unsplit medial consonant counts. */
  interludePlan?: InterludePlan;
  /** The selected attempt's boundary decision on the original sounds. */
  derivedBoundaries?: DerivedBoundaries;
  /** Root retries actually executed (0 = first try); use selection for outcome and selected index. */
  attempts: number;
  /** Absent in historical traces and manually assembled collector snapshots. */
  selection?: SelectionTrace;
  /** Morphology plan selected for this generation, independent of root length. */
  morphology?: MorphologyTrace;
  /** Structural decisions during syllable generation (boundary adjustments, extensions). */
  structural: StructuralTrace[];
  stages: StageSnapshot[];
  graphemeSelections: GraphemeTrace[];
  orthography?: OrthographyTrace;
  repairs: RepairTrace[];
  summary: { totalDecisions: number; repairCount: number; morphologyApplied: boolean };
}

function snapshotSyllables(syllables: Syllable[]): SyllableSnapshot[] {
  return syllables.map(s => {
    const reducedNuclei = s.nucleus.flatMap((p, index) => p.reduced ? [index] : []);
    const aspirated = (["onset", "nucleus", "coda"] as const).flatMap(segment =>
      s[segment].flatMap((p, index) => p.aspirated ? [{ segment, index }] : []));
    return {
      onset: s.onset.map(p => p.sound),
      nucleus: s.nucleus.map(p => p.sound),
      coda: s.coda.map(p => p.sound),
      stress: s.stress,
      ...(reducedNuclei.length > 0 ? { reducedNuclei } : {}),
      ...(aspirated.length > 0 ? { aspirated } : {}),
    };
  });
}

/** The word whose syllables a stage snapshot records. */
export interface StageSubject {
  syllables: Syllable[];
}

/** Run `run` as a trace stage when a collector is present; otherwise just run it. */
export function traceStage<T>(trace: TraceCollector | undefined, name: string, word: StageSubject, run: () => T): T {
  return trace ? trace.stage(name, word, run) : run();
}

export class TraceCollector {
  interludePlan?: InterludePlan;
  private derivedBoundaries?: DerivedBoundaries;

  recordDerivedBoundaries(boundaries: DerivedBoundaries): void {
    this.derivedBoundaries = boundaries;
  }

  baseSpelling?: BaseSpellingTrace;
  stressWeight?: StressWeightTrace;
  fittedStress?: FittedStressTrace;
  spellingBudgets?: SpellingBudgetOutcome[];
  stages: StageSnapshot[] = [];
  graphemeSelections: GraphemeTrace[] = [];
  orthographyTrace?: OrthographyTrace;
  repairs: RepairTrace[] = [];
  structural: StructuralTrace[] = [];
  morphologyTrace?: MorphologyTrace;
  random?: RandomStreamTrace;
  engine?: string;
  writer?: string;

  /**
   * Run `run` as the stage `name`, snapshotting `word.syllables` before and
   * after it. The after snapshot re-reads `word.syllables`, so a stage that
   * replaces the array is recorded with its result.
   */
  stage<T>(name: string, word: StageSubject, run: () => T): T {
    const before = snapshotSyllables(word.syllables);
    const result = run();
    this.stages.push({ name, before, after: snapshotSyllables(word.syllables) });
    return result;
  }

  recordSpellingBudget(outcome: SpellingBudgetOutcome): void {
    (this.spellingBudgets ??= []).push(outcome);
  }

  recordGraphemeSelection(entry: GraphemeTrace): void {
    this.graphemeSelections.push(entry);
  }

  /** Mark the selection at decision `index` as replaced by a certificate. A later respelling replaces an earlier one. */
  recordRespelling(index: number, respelled: GraphemeRespelling): void {
    for (let i = this.graphemeSelections.length - 1; i >= 0; i--) {
      if (this.graphemeSelections[i].index !== index) continue;
      this.graphemeSelections[i].respelled = respelled;
      return;
    }
  }

  /** Mark the selection at decision `index` as respelled by a hard-letter rule. */
  recordLetterRespelling(index: number, respelled: GraphemeLetterRespelling): void {
    for (let i = this.graphemeSelections.length - 1; i >= 0; i--) {
      if (this.graphemeSelections[i].index !== index) continue;
      this.graphemeSelections[i].letterRespelled = respelled;
      return;
    }
  }

  recordStructural(entry: StructuralTrace): void {
    this.structural.push(entry);
  }

  recordRepair(rule: string, before: string, after: string, detail?: string, nucleusReplacement?: NucleusReplacementTrace): void {
    if (before !== after) {
      const repair: RepairTrace = { rule, before, after, detail };
      if (nucleusReplacement) {
        repair.nucleusReplacement = {
          ...nucleusReplacement, coda: [...nucleusReplacement.coda], edges: { ...nucleusReplacement.edges },
        };
      }
      this.repairs.push(repair);
    }
  }

  syllableCount: number = 0;
  targetPhonemeCount?: number;
  syllablePlans?: SyllableShapePlan[];
  attempts: number = 0;
  selection?: SelectionTrace;

  toTrace(morphApplied: boolean): WordTrace {
    return {
      ...(this.random ? { random: this.random } : {}),
      ...(this.engine ? { engine: this.engine } : {}),
      ...(this.writer ? { writer: this.writer } : {}),
      syllableCount: this.syllableCount,
      targetPhonemeCount: this.targetPhonemeCount,
      syllablePlans: this.syllablePlans,
      ...(this.interludePlan && { interludePlan: this.interludePlan }),
      ...(this.derivedBoundaries && { derivedBoundaries: this.derivedBoundaries }),
      attempts: this.selection ? this.selection.attemptsExecuted - 1 : this.attempts,
      selection: this.selection,
      morphology: this.morphologyTrace,
      structural: this.structural,
      stages: this.stages,
      graphemeSelections: this.graphemeSelections,
      orthography: this.orthographyTrace,
      repairs: this.repairs,
      baseSpelling: this.baseSpelling,
      stressWeight: this.stressWeight,
      ...(this.fittedStress ? { fittedStress: this.fittedStress } : {}),
      ...(this.spellingBudgets ? { spellingBudgets: this.spellingBudgets } : {}),
      summary: {
        totalDecisions: this.graphemeSelections.length,
        repairCount: this.repairs.length,
        morphologyApplied: morphApplied,
      },
    };
  }
}
