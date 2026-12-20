import type { GraphemeReading, Phoneme } from "../types.js";

/** Fixed phone/structure context at the spelling-selection boundary. */
export interface GraphemeSlot {
  phoneme: Phoneme;
  prevPhoneme?: Phoneme;
  nextPhoneme?: Phoneme;
  index: number;
  total: number;
  position: "onset" | "nucleus" | "coda";
  syllableIndex: number;
  syllableCount: number;
  onsetLength: number;
  nucleusLength: number;
  codaLength: number;
  isCluster: boolean;
  stress?: string;
  /** Syllable position of the previous phone, if any. */
  previousPosition?: "onset" | "nucleus" | "coda";
  /** Written text known to follow this slot (the next part's spelling), if any. */
  nextWritten?: string;
}

/** Per-phoneme context for the doubling decision. */
export interface DoublingSlot {
  form: string;
  phoneme: Phoneme;
  position: "onset" | "nucleus" | "coda";
  prevPhoneme?: Phoneme;
  nextNucleus?: Phoneme;
  nucleusForm: string;
  stress?: string;
  prevReduced: boolean;
  isCluster: boolean;
  isFirstInCoda: boolean;
  isLastPhoneme: boolean;
  isEndOfWord: boolean;
  isMonosyllabic: boolean;
  nextIsConsonant: boolean;
}

export interface SpellingBudgetValues {
  consonantGraphemes: number;
  consonantLetters: number;
  finalConsonantLetters: number;
  vowelLetters: number;
}

export type SpellingBudgetKey = keyof SpellingBudgetValues;
export interface SpellingBudgetMeasurement {
  values: SpellingBudgetValues;
  limits: Partial<SpellingBudgetValues>;
  exceeded: SpellingBudgetKey[];
}

/** One member of the complete conditional selection replay, before string edits. */
export interface SpellingChoiceLicense {
  unitId: number;
  inventoryIndex: number;
  selected: string;
  afterDoubling: string;
  graphemeProbability: number;
  doublingProbability: number;
  pool: "ordinary" | "fallback";
  quotaRelaxed: boolean;
}

export interface SpellingUnitReplacement {
  unitId: number;
  phoneIds: number[];
  partId: number;
  inputCellIds: number[];
  before: string;
  after: string;
  reading: GraphemeReading;
}

/** Exact changed-region coverage; no claim about unchanged unresolved cells. */
export interface SpellingCoverageCertificate {
  version: 1;
  id: number;
  inputCellIds: number[];
  before: string;
  after: string;
  replacements: SpellingUnitReplacement[];
  choices: SpellingChoiceLicense[];
  /** Actual writer-boundary context and pre-plan state, retained for independent replay. */
  contexts: Array<{
    slot: GraphemeSlot;
    doubling: Omit<DoublingSlot, "form" | "nucleusForm">;
    inventoryIndex: number;
    afterDoubling: string;
  }>;
  phoneIds: number[];
  logProbability: number;
  budgets: SpellingBudgetMeasurement;
}

export type SpellingBudgetRefusal =
  | "unresolved-ownership"
  | "unknown-reading"
  | "construction-obligation"
  | "no-licensed-plan"
  | "search-budget"
  | "invalid-junction";

interface SpellingBudgetEpisode {
  version: 1;
  scope: "base-before-word-rules" | "base-after-word-rules" | "final-morphology";
  before: SpellingBudgetMeasurement;
  after: SpellingBudgetMeasurement;
  visitedAssignments: number;
  legalOptions: number;
  unresolvedCells: number;
  changedUnits: number[];
}

export type SpellingBudgetOutcome = SpellingBudgetEpisode & (
  | { status: "satisfied" }
  | { status: "respell"; certificateId: number; logProbability: number }
  | { status: "infeasible"; reason: SpellingBudgetRefusal; refusals: Partial<Record<SpellingBudgetRefusal, number>> }
);
