import type { LanguageConfig } from "../config/language.js";
import type { GenerationMode, LexicalForm, Phoneme, Syllable, SyllableShapePlan } from "../types.js";
import type { RNG } from "../utils/random.js";
import type { TraceCollector } from "./trace.js";

export type StressTemplate = readonly Syllable["stress"][];
export interface StressTemplateInput {
  mode: GenerationMode;
  plans: readonly SyllableShapePlan[];
  rand: RNG;
}
export type SampleStress = (input: StressTemplateInput) => StressTemplate | undefined;
export interface SecondaryPlacementInput {
  syllables: readonly Syllable[];
  rand: RNG;
}
export type PlaceReturnedSecondary = (input: {
  lexical: LexicalForm;
  surface: readonly Syllable[];
  rand: RNG;
}) => number | undefined;

export type PlaceSecondary = (input: SecondaryPlacementInput) => readonly number[];

export type ExperimentalStress =
  | { kind: "legacy" }
  | { kind: "late"; sample: SampleStress }
  | { kind: "early"; sample: SampleStress; secondary: boolean; minimumSecondaryLength?: number; closedOnly?: boolean; rhythm?: { phase: "before-alternation" | "after-alternation"; place: PlaceSecondary } };

export interface NucleusEligibility {
  banned: ReadonlySet<string>;
  redraw: () => RNG;
  observe?: (original: Phoneme, result: Phoneme, status: "kept" | "redrawn" | "empty") => void;
}

export interface AttemptObservation {
  attempt: number;
  plans: readonly SyllableShapePlan[];
  trace: TraceCollector;
}
export interface Experiment {
  stress: ExperimentalStress;
  placeReturnedSecondary?: PlaceReturnedSecondary;
  observeAttempt?: (proposal: AttemptObservation) => void;
}

export function hasCompleteStressTemplate(template: StressTemplate, length: number): boolean {
  const first = template.indexOf("ˈ");
  return template.length === length && first >= 0 && first === template.lastIndexOf("ˈ");
}

const experiments = new WeakMap<LanguageConfig, Experiment>();
export function withExperimentalRootStress(config: LanguageConfig, experiment: Experiment): LanguageConfig {
  const copy = { ...config };
  experiments.set(copy, experiment);
  return copy;
}
export const experimentalRootStressFor = (config: LanguageConfig) => experiments.get(config);
