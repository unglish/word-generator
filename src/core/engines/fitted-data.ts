/** The dictionary counts that a fitted root engine draws from, built by `npm run fit:engine-tables`. */
import type { Phoneme } from "../../types.js";
import type { StressLevelLetter } from "../fitted-stress-data.js";

export const FITTED_ENGINE_TABLES_VERSION = "e2-engine-tables-v2" as const;

/** Where a syllable sits in its root. */
export type FittedPos = "mono" | "init" | "medial" | "final";
export type FittedStressLetter = StressLevelLetter;

/** Syllables in a root whose endings are counted apart: two, three, or four and more. */
export type RootLengthClass = "2" | "3" | "4+";

export const rootLengthClass = (syllables: number): RootLengthClass | undefined =>
  syllables < 2 ? undefined : syllables === 2 ? "2" : syllables === 3 ? "3" : "4+";

export interface FittedWeightedOutcome {
  /** Sounds with a space between them. */
  readonly outcome: string;
  readonly weight: number;
}

type Rows = readonly FittedWeightedOutcome[];
type Counts = Readonly<Record<string, number>>;

export interface FittedEngineTables {
  readonly version: typeof FITTED_ENGINE_TABLES_VERSION;
  readonly source: {
    readonly mappedRootsDigest: string;
    readonly policy: string;
    readonly weighting: string;
    readonly roots: number;
    readonly monoExcludedUnstressed: number;
  };
  readonly onsetByPos: Readonly<Record<FittedPos, Rows>>;
  readonly codaByPos: Readonly<Record<FittedPos, Rows>>;
  /** Nucleus and coda together by position, at any stress. */
  readonly rimeByPos: Readonly<Record<FittedPos, Rows>>;
  /** Nucleus and coda together by `${pos}:${stress}`. */
  readonly rimeByPosStress: Readonly<Record<string, Rows>>;
  /** The `final:${stress}` counts of `rimeByPosStress` split by root length, then stress. */
  readonly finalRimesByLength: Readonly<Record<RootLengthClass, Readonly<Record<FittedStressLetter, Counts>>>>;
  /**
   * Counts of whole endings in roots of three or more syllables, by `endingKey`.
   * An ending is `vowel/coda/onset/vowel/coda` from the last vowel but one, with
   * spaces inside clusters.
   */
  readonly rootEndings: Readonly<Record<string, Counts>>;
  /** Counts of two vowels in a row, by first vowel, then second. */
  readonly vowelPairs: Readonly<Record<string, Counts>>;
  /** Each onset's syllables by vowel and by `${pos}:${stress}`, with spaces inside onsets. */
  readonly onsetVowels: Readonly<Record<string, { readonly vowels: Counts; readonly places: Counts }>>;
  /** Onsets by `${pos}|${sound}`, the sound that ends the syllable before. */
  readonly onsetByPrev: Readonly<Record<string, Rows>>;
  /** Nuclei by `${pos}|${sound}`, the onset's last sound or `#`. */
  readonly nucleusByOnset: Readonly<Record<string, Rows>>;
  /** The same by that sound's natural class, for sounds with few roots. */
  readonly nucleusByOnsetClass: Readonly<Record<string, Rows>>;
  /** Nuclei by `${pos}:${stress}|${sound}`. */
  readonly nucleusByOnsetStress: Readonly<Record<string, Rows>>;
  readonly nucleusByOnsetClassStress: Readonly<Record<string, Rows>>;
}

/** Every rime the tables hold at any position and stress. */
export const attestedRimes = ({ rimeByPos, rimeByPosStress }: FittedEngineTables): ReadonlySet<string> =>
  new Set([...Object.values(rimeByPos), ...Object.values(rimeByPosStress)]
    .flatMap((rows) => rows.flatMap(({ outcome, weight }) => weight > 0 ? [outcome] : [])));

export function fittedPosition(index: number, syllableCount: number): FittedPos {
  if (syllableCount === 1) return "mono";
  if (index === 0) return "init";
  return index === syllableCount - 1 ? "final" : "medial";
}

/** Look up an outcome's sounds in an inventory. Gives nothing when it lacks one of them. */
export function clusterResolver(inventory: readonly Phoneme[]): (outcome: string) => readonly Phoneme[] | undefined {
  const bySound = new Map(inventory.map((phoneme) => [phoneme.sound, phoneme]));
  return (outcome) => {
    const phonemes = outcome.split(" ").flatMap((sound) => bySound.get(sound) ?? []);
    if (outcome === "") return [];
    return phonemes.length === outcome.split(" ").length ? phonemes : undefined;
  };
}

/** The key of `rootEndings`: root length, the last two syllables' stress, and their planned cluster lengths. */
export const endingKey = (length: RootLengthClass, stress: string, coda: number, lastOnset: number, lastCoda: number): string =>
  `${length}|${stress}|${coda}|${lastOnset}|${lastCoda}`;
